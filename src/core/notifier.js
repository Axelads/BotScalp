/**
 * Service de notifications : Telegram + ntfy.sh
 * Charge les variables depuis process.env (chargé par dotenv dans worker.js)
 */

const TelegramBot = require('node-telegram-bot-api');

let _telegramBot = null;

function getTelegramBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  if (!_telegramBot) {
    _telegramBot = new TelegramBot(token);
  }
  return _telegramBot;
}

/**
 * @param {object} params
 * @param {string} params.agentName    Nom de l'agent (ex: "iPhone 15 Pro")
 * @param {string} params.title        Titre de l'annonce
 * @param {number} params.price        Prix en €
 * @param {string} params.url          Lien leboncoin
 * @param {string} [params.location]   Ville
 * @param {string} [params.imageUrl]   URL de l'image
 */
async function sendAlert({ agentName, title, price, url, location, imageUrl }) {
  const errors = [];

  await Promise.allSettled([
    sendTelegram({ agentName, title, price, url, location }).catch(e => errors.push(`Telegram: ${e.message}`)),
    sendNtfy({ agentName, title, price, url }).catch(e => errors.push(`ntfy: ${e.message}`)),
  ]);

  if (errors.length > 0) {
    console.error(`[notifier] Erreurs d'envoi: ${errors.join(' | ')}`);
  }
}

async function sendTelegram({ agentName, title, price, url, location }) {
  const bot = getTelegramBot();
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!bot || !chatId) {
    console.warn('[notifier] Telegram non configuré (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID manquants)');
    return;
  }

  const locationStr = location ? `📍 ${location}\n` : '';
  const text =
    `🚨 *Nouvelle annonce — ${agentName}*\n\n` +
    `*${title}*\n` +
    `💰 *${price}€*\n` +
    `${locationStr}` +
    `🔗 [Voir l'annonce](${url})`;

  await bot.sendMessage(chatId, text, {
    parse_mode: 'Markdown',
    disable_web_page_preview: false,
  });
}

async function sendNtfy({ agentName, title, price, url }) {
  const topic = process.env.NTFY_TOPIC || 'botscalp-alerts';

  const response = await fetch(`https://ntfy.sh/${topic}`, {
    method: 'POST',
    headers: {
      'Title': `${agentName} - ${price}EUR`,
      'Priority': 'urgent',
      'Tags': 'shopping,moneybag',
      'Click': url,
      'Content-Type': 'text/plain',
    },
    body: `${title}\n${price}EUR\n${url}`,
  });

  if (!response.ok) {
    throw new Error(`ntfy.sh ${response.status}`);
  }
}

/**
 * Envoie un message de test pour vérifier la configuration.
 */
async function sendTest() {
  console.log('[notifier] Envoi d\'un message de test...');
  await sendAlert({
    agentName: 'Test',
    title: 'Ceci est un test BotScalp',
    price: 0,
    url: 'https://www.leboncoin.fr',
    location: 'Paris',
  });
  console.log('[notifier] Message de test envoyé.');
}

module.exports = { sendAlert, sendTest };
