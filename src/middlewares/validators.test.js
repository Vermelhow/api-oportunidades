import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    validateOportunidadeCriar,
    validateOportunidadeAtualizar
} from './validators.js';

const TIPOS = ['emprego', 'estagio', 'curso', 'evento', 'projeto', 'voluntariado'];

const corpoCriacao = (tipo) => ({
    titulo: 'Oficina de reforço escolar',
    descricao: 'Voluntários para apoiar crianças em reforço escolar aos sábados.',
    categoria_id: 1,
    organizacao_id: 1,
    tipo
});

// Executa a cadeia de validadores como o Express faria e devolve o erro (ou null)
async function executar(validadores, body) {
    const req = { body, params: {}, query: {}, headers: {}, cookies: {} };

    for (const middleware of validadores) {
        try {
            await new Promise((resolve, reject) => {
                const retorno = middleware(req, {}, (erro) => (erro ? reject(erro) : resolve()));
                Promise.resolve(retorno).catch(reject);
            });
        } catch (erro) {
            return erro;
        }
    }
    return null;
}

test('criação e atualização aceitam os mesmos tipos de oportunidade', async () => {
    for (const tipo of TIPOS) {
        assert.equal(await executar(validateOportunidadeCriar, corpoCriacao(tipo)), null, `criar ${tipo}`);
        assert.equal(await executar(validateOportunidadeAtualizar, { tipo }), null, `atualizar ${tipo}`);
    }
});

test('atualizar oportunidade voluntariado com os demais campos do formulário', async () => {
    const erro = await executar(validateOportunidadeAtualizar, {
        ...corpoCriacao('voluntariado'),
        titulo: 'Oficina de reforço escolar (editada)'
    });
    assert.equal(erro, null);
});

test('tipo inválido continua sendo rejeitado na criação e na atualização', async () => {
    for (const validadores of [validateOportunidadeCriar, validateOportunidadeAtualizar]) {
        const body = validadores === validateOportunidadeCriar ? corpoCriacao('freelancer') : { tipo: 'freelancer' };
        const erro = await executar(validadores, body);

        assert.equal(erro?.status, 400);
        assert.ok(erro.details.some((d) => d.field === 'tipo'));
    }
});

test('mensagem de tipo inválido é a mesma e lista voluntariado', async () => {
    const criar = await executar(validateOportunidadeCriar, corpoCriacao('x'));
    const atualizar = await executar(validateOportunidadeAtualizar, { tipo: 'x' });
    const mensagem = (erro) => erro.details.find((d) => d.field === 'tipo').message;

    assert.equal(mensagem(atualizar), mensagem(criar));
    assert.match(mensagem(atualizar), /voluntariado/);
});
