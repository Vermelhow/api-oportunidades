import { test } from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import * as m001 from './migrations/001_criar_tabela_categorias.js';
import * as m002 from './migrations/002_criar_tabela_organizacoes.js';
import * as m003 from './migrations/003_criar_tabela_oportunidades.js';
import * as m004 from './migrations/004_criar_tabela_pessoas.js';
import * as m005 from './migrations/005_criar_tabela_interesses.js';
import * as m006 from './migrations/006_tornar_senha_organizacoes_opcional.js';

// Banco no estado anterior à 006, com dados e um ID de organização já "consumido" (sequência 3, maior ID 2)
function criarBancoAntigo() {
    const db = new Database(':memory:');
    db.pragma('foreign_keys = ON');
    for (const m of [m001, m002, m003, m004, m005]) m.up(db);

    db.exec(`
        INSERT INTO categorias (nome) VALUES ('Emprego');
        INSERT INTO organizacoes (nome, email, senha) VALUES ('Org A', 'a@org.test', 'hash-a');
        INSERT INTO organizacoes (nome, email, senha, telefone) VALUES ('Org B', 'b@org.test', 'hash-b', '1199');
        INSERT INTO organizacoes (nome, email, senha) VALUES ('Org C', 'c@org.test', 'hash-c');
        DELETE FROM organizacoes WHERE id = 3;
        INSERT INTO oportunidades (titulo, descricao, categoria_id, organizacao_id, tipo)
            VALUES ('Vaga 1', 'Descrição da vaga 1', 1, 1, 'emprego'), ('Vaga 2', 'Descrição da vaga 2', 1, 1, 'voluntariado'),
                   ('Vaga 3', 'Descrição da vaga 3', 1, 2, 'curso');
        INSERT INTO pessoas (nome, email, senha) VALUES ('Ana', 'ana@pessoa.test', 'hash');
        INSERT INTO interesses (pessoa_id, oportunidade_id) VALUES (1, 1);
    `);
    return db;
}

// Reproduz o que o executor de migrations faz: FKs desligadas fora da transação e religadas no final
function aplicarComoExecutor(db, migracao) {
    db.pragma('foreign_keys = OFF');
    db.prepare('BEGIN TRANSACTION').run();
    try {
        migracao.up(db);
        db.prepare('COMMIT').run();
    } catch (erro) {
        db.prepare('ROLLBACK').run();
        throw erro;
    } finally {
        db.pragma('foreign_keys = ON');
    }
}

const retrato = (db) => ({
    organizacoes: db.prepare('SELECT * FROM organizacoes ORDER BY id').all(),
    oportunidades: db.prepare('SELECT * FROM oportunidades ORDER BY id').all(),
    interesses: db.prepare('SELECT * FROM interesses ORDER BY id').all()
});

test('antes da 006 o cadastro sem senha falha; depois funciona e todos os dados são preservados', () => {
    const db = criarBancoAntigo();
    const insertSemSenha = () => db.prepare("INSERT INTO organizacoes (nome, email) VALUES ('Nova', 'nova@org.test')").run();
    const antes = retrato(db);

    assert.throws(insertSemSenha, /NOT NULL constraint failed: organizacoes.senha/);
    assert.equal(m006.disableForeignKeys, true);

    aplicarComoExecutor(db, m006);

    assert.deepEqual(retrato(db), antes);
    assert.deepEqual(
        db.prepare("SELECT seq, typeof(seq) AS tipo FROM sqlite_sequence WHERE name = 'organizacoes'").get(),
        { seq: 3, tipo: 'integer' }
    );
    assert.equal(insertSemSenha().lastInsertRowid, 4, 'IDs já usados não são reaproveitados');
    assert.equal(db.prepare('SELECT senha FROM organizacoes WHERE id = 4').get().senha, null);
    assert.throws(
        () => db.prepare("INSERT INTO organizacoes (nome, email) VALUES ('Dup', 'a@org.test')").run(),
        /UNIQUE constraint failed: organizacoes.email/
    );
    assert.equal(db.pragma('integrity_check', { simple: true }), 'ok');
    assert.deepEqual(db.pragma('foreign_key_check'), []);
});

test('as chaves estrangeiras continuam valendo depois da 006', () => {
    const db = criarBancoAntigo();
    aplicarComoExecutor(db, m006);

    assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
    assert.throws(
        () => db.prepare(`INSERT INTO oportunidades (titulo, descricao, categoria_id, organizacao_id, tipo)
                          VALUES ('Órfã', 'Sem organização existente', 1, 999, 'emprego')`).run(),
        /FOREIGN KEY constraint failed/
    );

    db.prepare('DELETE FROM organizacoes WHERE id = 1').run();
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM oportunidades').get().n, 1, 'cascata preservada');
});

test('com foreign_keys=ON a 006 se recusa a rodar e nada é apagado', () => {
    const db = criarBancoAntigo();
    const antes = retrato(db);

    assert.throws(() => m006.up(db), /foreign_keys=OFF/);
    assert.deepEqual(retrato(db), antes);
});

test('aplicar a 006 de novo não altera nada', () => {
    const db = criarBancoAntigo();
    aplicarComoExecutor(db, m006);
    const depois = retrato(db);

    aplicarComoExecutor(db, m006);
    assert.deepEqual(retrato(db), depois);
});

test('down só volta a exigir senha quando nenhuma organização está sem senha', () => {
    const db = criarBancoAntigo();
    aplicarComoExecutor(db, m006);
    db.prepare("INSERT INTO organizacoes (nome, email) VALUES ('Sem senha', 'x@org.test')").run();

    assert.throws(() => aplicarComoExecutor(db, { up: m006.down }), /sem senha/);

    db.prepare("UPDATE organizacoes SET senha = 'hash-x' WHERE senha IS NULL").run();
    const antes = retrato(db);
    aplicarComoExecutor(db, { up: m006.down });

    assert.deepEqual(retrato(db), antes);
    assert.throws(
        () => db.prepare("INSERT INTO organizacoes (nome, email) VALUES ('Y', 'y@org.test')").run(),
        /NOT NULL constraint failed: organizacoes.senha/
    );
});
