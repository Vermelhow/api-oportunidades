import "dotenv/config";
import app from "./src/app.js";
import { runMigrations } from "./src/database/migrations.js";

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST;
const ENV = process.env.NODE_ENV || "development";

async function onServerStarted() {
  // Executa as migrations pendentes
  await runMigrations();
  
  // Log de inicialização
  console.log(`
🚀 Servidor iniciado!
📍 URL: http://${HOST || "localhost"}:${PORT}
🌍 Ambiente: ${ENV}
⏰ ${new Date().toLocaleString()}
  `);
}

// Sem HOST, mantém o bind padrão atual. O valor pode restringir o servidor a uma interface local.
if (HOST) {
  app.listen(PORT, HOST, onServerStarted);
} else {
  app.listen(PORT, onServerStarted);
}
