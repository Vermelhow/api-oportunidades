// Torna organizacoes.senha opcional.
//
// O cadastro de organizações pelo painel não define senha e o controller não grava esse
// campo, então o INSERT falhava com "NOT NULL constraint failed: organizacoes.senha" (HTTP 500).
//
// O SQLite não tem ALTER COLUMN: a tabela é recriada (procedimento de 12 passos da documentação
// oficial) e todas as linhas, o contador de IDs (sqlite_sequence) e o UNIQUE de email são mantidos.
//
// ATENÇÃO: oportunidades.organizacao_id referencia organizacoes com ON DELETE CASCADE. Com
// foreign_keys=ON, o DROP TABLE apagaria em cascata as oportunidades (e seus interesses).
// Por isso esta migration exige foreign_keys=OFF. O executor (migrations.js) desliga o PRAGMA
// antes do BEGIN quando o módulo exporta disableForeignKeys, e a migration se recusa a rodar
// se o PRAGMA estiver ligado, para nunca destruir dados por engano.
export const disableForeignKeys = true;

const COLUNAS = [
    'id', 'nome', 'descricao', 'email', 'senha', 'telefone',
    'website', 'endereco', 'linkedin_url', 'instagram_url', 'created_at', 'updated_at'
];

function exigirForeignKeysDesligadas(db) {
    if (db.pragma('foreign_keys', { simple: true }) === 1) {
        throw new Error(
            'Migration 006 recria "organizacoes" e precisa rodar com foreign_keys=OFF, ' +
            'senão o ON DELETE CASCADE apagaria oportunidades. Execute-a pelo executor de migrations.'
        );
    }
}

// Recria a tabela mantendo os dados; só a obrigatoriedade de "senha" muda
function recriarOrganizacoes(db, senhaObrigatoria) {
    const colunasAtuais = db.pragma('table_info(organizacoes)').map((c) => c.name);
    if (colunasAtuais.join(',') !== COLUNAS.join(',')) {
        throw new Error(
            `Estrutura inesperada em "organizacoes" (${colunasAtuais.join(', ')}). ` +
            'A tabela não foi alterada, para evitar perda de dados.'
        );
    }

    const sequencia = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'organizacoes'").get();
    const lista = COLUNAS.join(', ');

    db.prepare(`
        CREATE TABLE organizacoes_nova (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            descricao TEXT,
            email TEXT NOT NULL UNIQUE,
            senha TEXT${senhaObrigatoria ? ' NOT NULL' : ''},
            telefone TEXT,
            website TEXT,
            endereco TEXT,
            linkedin_url TEXT,
            instagram_url TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();

    db.prepare(`INSERT INTO organizacoes_nova (${lista}) SELECT ${lista} FROM organizacoes`).run();

    const antes = db.prepare('SELECT COUNT(*) AS total FROM organizacoes').get().total;
    const depois = db.prepare('SELECT COUNT(*) AS total FROM organizacoes_nova').get().total;
    if (antes !== depois) {
        throw new Error(`Cópia de "organizacoes" incompleta (${depois} de ${antes} linhas).`);
    }

    db.prepare('DROP TABLE organizacoes').run();
    db.prepare('ALTER TABLE organizacoes_nova RENAME TO organizacoes').run();

    // Mantém o próximo ID: sem isto, IDs de organizações excluídas poderiam ser reaproveitados
    if (sequencia) {
        const ajuste = db.prepare("UPDATE sqlite_sequence SET seq = MAX(seq, CAST(? AS INTEGER)) WHERE name = 'organizacoes'")
            .run(sequencia.seq);
        if (ajuste.changes === 0) {
            db.prepare("INSERT INTO sqlite_sequence (name, seq) VALUES ('organizacoes', CAST(? AS INTEGER))").run(sequencia.seq);
        }
    }
}

export function up(db) {
    exigirForeignKeysDesligadas(db);

    const senha = db.pragma('table_info(organizacoes)').find((c) => c.name === 'senha');
    if (senha && senha.notnull === 0) return; // já aplicada

    recriarOrganizacoes(db, false);
}

export function down(db) {
    exigirForeignKeysDesligadas(db);

    const semSenha = db.prepare('SELECT COUNT(*) AS total FROM organizacoes WHERE senha IS NULL').get().total;
    if (semSenha > 0) {
        throw new Error(`${semSenha} organização(ões) sem senha: não é possível voltar a exigir NOT NULL.`);
    }

    recriarOrganizacoes(db, true);
}
