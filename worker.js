/**
 * Worker BotScalp — processus indépendant de scraping.
 * Lancer avec : npm run worker
 *
 * Charge les variables d'environnement depuis .env.local,
 * initialise la DB, puis démarre le scheduler.
 */

// Charger .env.local manuellement (Node.js 20+ a --env-file, on reste compatible)
const fs = require('fs');
const path = require('path');

const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
  console.log('[worker] Variables d\'environnement chargées depuis .env.local');
} else {
  console.warn('[worker] .env.local introuvable — variables d\'environnement non chargées.');
}

// Vérification de la configuration
const missingVars = [];
if (!process.env.TELEGRAM_BOT_TOKEN) missingVars.push('TELEGRAM_BOT_TOKEN');
if (!process.env.TELEGRAM_CHAT_ID) missingVars.push('TELEGRAM_CHAT_ID');

if (missingVars.length > 0) {
  console.warn(`[worker] ⚠️  Variables manquantes : ${missingVars.join(', ')}`);
  console.warn('[worker] Les notifications Telegram seront désactivées.');
  console.warn('[worker] Édite .env.local pour configurer tes tokens.\n');
}

// Démarrer le scheduler
const { start } = require('./src/core/scheduler');
start();

// Graceful shutdown
async function shutdown(signal) {
  console.log(`\n[worker] ${signal} reçu, arrêt propre...`);
  const { closeBrowser } = require('./src/core/scraper');
  await closeBrowser().catch(() => {});
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
