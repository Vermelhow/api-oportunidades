import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import * as m001 from '../database/migrations/001_criar_tabela_categorias.js';
import * as m002 from '../database/migrations/002_criar_tabela_organizacoes.js';
import * as m003 from '../database/migrations/003_criar_tabela_oportunidades.js';
import * as m004 from '../database/migrations/004_criar_tabela_pessoas.js';
import * as m005 from '../database/migrations/005_criar_tabela_interesses.js';
import * as m006 from '../database/migrations/006_tornar_senha_organizacoes_opcional.js';

// O db.js abre o banco em ~/Library/Application Support/..., então o HOME é trocado por uma
// pasta temporária ANTES de importar o app. Nenhum teste toca no banco real.
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'oport-teste-'));
process.env.HOME = pasta;
process.env.JWT_SECRET = 'segredo-somente-para-testes';
if (!os.homedir().startsWith(os.tmpdir())) {
    throw new Error('HOME não está isolado: teste abortado para proteger o banco real');
}
console.log = console.warn = console.error = console.debug = console.info = () => {}; // o db.js loga todo SQL

let db;
let servidor;
let base;
let token;
let categoriaId;
let organizacaoId;

async function chamar(metodo, caminho, { token: jwtToken, autorizacao, corpo } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (autorizacao !== undefined) headers.Authorization = autorizacao;
    else if (jwtToken) headers.Authorization = `Bearer ${jwtToken}`;

    const resposta = await fetch(base + caminho, {
        method: metodo,
        headers,
        body: corpo === undefined ? undefined : JSON.stringify(corpo)
    });
    let json = null;
    try { json = await resposta.json(); } catch { /* 204 sem corpo */ }
    return { status: resposta.status, corpo: json };
}

// Retrato das categorias e organizações, para provar que requisições rejeitadas não alteram nada
async function retrato() {
    return JSON.stringify({
        categorias: (await chamar('GET', '/api/categorias')).corpo.data,
        organizacoes: (await chamar('GET', '/api/organizacoes')).corpo.data
    });
}

before(async () => {
    ({ db } = await import('../database/db.js'));
    assert.ok(db.name.startsWith(pasta), `banco fora da pasta temporária: ${db.name}`);

    for (const migracao of [m001, m002, m003, m004, m005, m006]) {
        if (migracao.disableForeignKeys) db.pragma('foreign_keys = OFF');
        migracao.up(db);
        db.pragma('foreign_keys = ON');
    }

    const { default: app } = await import('../app.js');
    servidor = app.listen(0);
    await new Promise((resolve) => servidor.once('listening', resolve));
    base = `http://127.0.0.1:${servidor.address().port}`;

    // usuário comum criado pelo cadastro público: fornece um token real, sem forjar credenciais
    const cadastro = await chamar('POST', '/api/pessoas', {
        corpo: { nome: 'Usuario Teste', email: 'usuario.teste@exemplo.test', senha: 'Senha1234' }
    });
    token = cadastro.corpo.data.token;

    categoriaId = (await chamar('POST', '/api/categorias', { token, corpo: { nome: 'Categoria Base' } })).corpo.data.id;
    organizacaoId = (await chamar('POST', '/api/organizacoes', {
        token, corpo: { nome: 'Organizacao Base', email: 'base@org.test' }
    })).corpo.data.id;
});

after(async () => {
    servidor?.closeAllConnections?.();
    await new Promise((resolve) => (servidor ? servidor.close(resolve) : resolve()));
    db?.close();
    fs.rmSync(pasta, { recursive: true, force: true });
});

// Escritas de categorias e organizações; o corpo é válido para provar que o bloqueio vem da autenticação
const escritas = () => [
    ['POST', '/api/categorias', { nome: 'Categoria Anonima' }],
    ['PUT', `/api/categorias/${categoriaId}`, { nome: 'Categoria Alterada' }],
    ['DELETE', `/api/categorias/${categoriaId}`],
    ['POST', '/api/organizacoes', { nome: 'Organizacao Anonima', email: 'anonima@org.test' }],
    ['PUT', `/api/organizacoes/${organizacaoId}`, { nome: 'Organizacao Alterada' }],
    ['DELETE', `/api/organizacoes/${organizacaoId}`]
];

test('consultas GET de categorias e organizações continuam públicas', async () => {
    for (const caminho of [
        '/api/categorias', `/api/categorias/${categoriaId}`,
        '/api/organizacoes', `/api/organizacoes/${organizacaoId}`,
        '/api/oportunidades'
    ]) {
        assert.equal((await chamar('GET', caminho)).status, 200, `GET ${caminho}`);
    }
});

test('POST, PUT e DELETE sem token retornam 401 e não alteram nada', async () => {
    const antes = await retrato();

    for (const [metodo, caminho, corpo] of escritas()) {
        const { status, corpo: resposta } = await chamar(metodo, caminho, { corpo });
        assert.equal(status, 401, `${metodo} ${caminho}`);
        assert.equal(resposta.message, 'Token não fornecido');
    }

    assert.equal(await retrato(), antes);
});

test('a autenticação vem antes da validação: corpo ou id inválidos sem token também dão 401', async () => {
    for (const [metodo, caminho, corpo] of [
        ['POST', '/api/categorias', {}],
        ['PUT', '/api/categorias/abc', { nome: 'x' }],
        ['DELETE', '/api/categorias/abc'],
        ['POST', '/api/organizacoes', {}],
        ['PUT', '/api/organizacoes/abc', { email: 'invalido' }],
        ['DELETE', '/api/organizacoes/abc']
    ]) {
        assert.equal((await chamar(metodo, caminho, { corpo })).status, 401, `${metodo} ${caminho}`);
    }
});

test('token ausente, malformado, de outro segredo ou expirado é rejeitado com 401', async () => {
    const outroSegredo = jwt.sign({ id: 1, email: 'x@x.test' }, 'outro-segredo');
    const expirado = jwt.sign({ id: 1, email: 'x@x.test' }, process.env.JWT_SECRET, { expiresIn: -60 });
    const antes = await retrato();

    for (const autorizacao of [
        'Bearer lixo', 'Bearer ', `Token ${token}`, token, `Bearer ${outroSegredo}`, `Bearer ${expirado}`
    ]) {
        for (const [metodo, caminho, corpo] of escritas()) {
            const { status } = await chamar(metodo, caminho, { autorizacao, corpo });
            assert.equal(status, 401, `${metodo} ${caminho} com "${autorizacao.slice(0, 15)}"`);
        }
    }

    assert.equal(await retrato(), antes);
});

test('com token válido o CRUD de categorias continua funcionando', async () => {
    const criada = await chamar('POST', '/api/categorias', { token, corpo: { nome: 'Categoria Nova', descricao: 'Teste' } });
    assert.equal(criada.status, 201);
    const id = criada.corpo.data.id;

    assert.equal((await chamar('GET', `/api/categorias/${id}`)).corpo.data.nome, 'Categoria Nova');
    assert.equal((await chamar('POST', '/api/categorias', { token, corpo: { nome: 'Categoria Nova' } })).status, 409);
    assert.equal((await chamar('POST', '/api/categorias', { token, corpo: {} })).status, 400);

    const editada = await chamar('PUT', `/api/categorias/${id}`, { token, corpo: { descricao: 'Alterada' } });
    assert.equal(editada.status, 200);
    assert.equal(editada.corpo.data.descricao, 'Alterada');
    assert.equal((await chamar('PUT', '/api/categorias/999999', { token, corpo: { descricao: 'x' } })).status, 404);

    assert.equal((await chamar('DELETE', `/api/categorias/${id}`, { token })).status, 204);
    assert.equal((await chamar('GET', `/api/categorias/${id}`)).status, 404);
    assert.equal((await chamar('DELETE', `/api/categorias/${id}`, { token })).status, 404);
});

test('com token válido o CRUD de organizações continua funcionando', async () => {
    const criada = await chamar('POST', '/api/organizacoes', {
        token, corpo: { nome: 'Organizacao Nova', email: 'nova@org.test', telefone: '(13) 99999-0000' }
    });
    assert.equal(criada.status, 201);
    const id = criada.corpo.data.id;

    assert.equal((await chamar('GET', `/api/organizacoes/${id}`)).corpo.data.email, 'nova@org.test');
    assert.equal((await chamar('POST', '/api/organizacoes', { token, corpo: { nome: 'Outra', email: 'nova@org.test' } })).status, 400);
    assert.equal((await chamar('POST', '/api/organizacoes', { token, corpo: {} })).status, 400);

    const editada = await chamar('PUT', `/api/organizacoes/${id}`, { token, corpo: { descricao: 'Alterada' } });
    assert.equal(editada.status, 200);
    assert.equal(editada.corpo.data.descricao, 'Alterada');
    assert.equal((await chamar('PUT', '/api/organizacoes/999999', { token, corpo: { descricao: 'x' } })).status, 404);

    assert.equal((await chamar('DELETE', `/api/organizacoes/${id}`, { token })).status, 204);
    assert.equal((await chamar('GET', `/api/organizacoes/${id}`)).status, 404);
});

test('o token também vale no login: quem entra pelo fluxo normal consegue escrever', async () => {
    const login = await chamar('POST', '/api/pessoas/login', {
        corpo: { email: 'usuario.teste@exemplo.test', senha: 'Senha1234' }
    });
    assert.equal(login.status, 200);

    const criada = await chamar('POST', '/api/categorias', { token: login.corpo.data.token, corpo: { nome: 'Via Login' } });
    assert.equal(criada.status, 201);
});
