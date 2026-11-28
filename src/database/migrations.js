import { db } from './db.js';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cria a tabela de controle de migrations se não existir
function initMigrationsTable() {
    db.prepare(`
        CREATE TABLE IF NOT EXISTS migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();
}

// Executa uma migration específica dentro de uma transação
function executeMigration(file, migrationModule) {
    // Migrations que recriam tabelas referenciadas por chaves estrangeiras precisam rodar com
    // foreign_keys=OFF. O PRAGMA é ignorado dentro de transação, então é desligado antes do BEGIN.
    const semForeignKeys = migrationModule.disableForeignKeys === true;
    if (semForeignKeys) {
        db.pragma('foreign_keys = OFF');
    }

    try {
        const violacoesAntes = semForeignKeys ? db.pragma('foreign_key_check').length : 0;

        db.prepare('BEGIN TRANSACTION').run();
        
        // Executa a migration
        migrationModule.up(db);

        // Com as FKs desligadas, garante que a migration não deixou referências quebradas
        if (semForeignKeys && db.pragma('foreign_key_check').length > violacoesAntes) {
            throw new Error(`Migration ${file} deixaria referências inválidas entre tabelas; alterações desfeitas.`);
        }
        
        // Registra a execução
        db.prepare("INSERT INTO migrations (name) VALUES (?)").run(file);
        
        // Commit se tudo deu certo
        db.prepare('COMMIT').run();
    } catch (err) {
        // Rollback em caso de erro
        db.prepare('ROLLBACK').run();
        throw err;
    } finally {
        if (semForeignKeys) {
            db.pragma('foreign_keys = ON');
        }
    }
}

// Executa todas as migrations pendentes
export async function runMigrations() {
    try {
        console.log("Verificando migrations...");
        initMigrationsTable();

        // Verifica as migrations já executadas
        const executedMigrations = db.prepare("SELECT name FROM migrations").all().map(m => m.name);

        // Lista todos os arquivos de migration (ignora ocultos, como os "._*" que o macOS cria em discos ExFAT)
        const files = fs.readdirSync(path.join(__dirname, "migrations"))
            .filter(f => f.endsWith('.js') && !f.startsWith('.'))
            .sort(); // Garante ordem de execução

        for (const file of files) {
            if (!executedMigrations.includes(file)) {
                console.log('Executando migration:', file);
                
                try {
                    // Carrega o módulo de migration
                    const migrationPath = path.join(__dirname, "migrations", file);
                    const migrationModule = await import('file:///' + migrationPath.replaceAll('\\', '/'));

                    // Executa a migration
                    executeMigration(file, migrationModule);
                    
                    console.log('Migration', file, 'executada com sucesso!');
                } catch (error) {
                    console.error('Erro ao executar migration', file, ':', error);
                    throw error;
                }
            }
        }

        console.log("Migrations concluídas!");
    } catch (error) {
        console.error("Erro ao executar migrations:", error);
        throw error;
    }
}

// Se este arquivo for executado diretamente
if (import.meta.url === new URL(import.meta.resolve(import.meta.url)).href) {
    try {
        runMigrations();
    } catch (error) {
        console.error('Erro no processo de migração:', error);
        process.exit(1);
    }
}