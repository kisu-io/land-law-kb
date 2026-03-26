import 'dotenv/config';
import { postJson, fetchUrl, sleep } from '../utils/http.js';
import { handleCommand } from './commands.js';
import { logger } from '../utils/logger.js';

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) { console.error('TELEGRAM_BOT_TOKEN not set'); process.exit(1); }

const API = `https://api.telegram.org/bot${TOKEN}`;

async function sendMessage(chatId, text, parseMode = 'HTML') {
  try {
    await postJson(`${API}/sendMessage`, {
      chat_id: chatId,
      text,
      parse_mode: parseMode,
      disable_web_page_preview: true,
    });
  } catch (err) {
    logger.error('Send message failed', { chatId, error: err.message });
  }
}

async function processUpdate(update) {
  const msg = update.message || update.edited_message;
  if (!msg || !msg.text) return;

  const { chat, from, text } = msg;
  logger.info('Received message', { from: from.id, text: text.slice(0, 50) });

  // Only handle commands
  if (!text.startsWith('/')) return;

  const replies = await handleCommand(text, from.id);
  for (const reply of replies) {
    await sendMessage(chat.id, reply);
    if (replies.length > 1) await sleep(300); // avoid flood limits
  }
}

async function startPolling() {
  let offset = 0;
  logger.info('Telegram bot started (long polling)');

  // Send startup message to verify token
  try {
    const me = await fetchUrl(`${API}/getMe`);
    const botInfo = JSON.parse(me.body);
    logger.info('Bot info', { username: botInfo.result?.username });
  } catch (err) {
    logger.error('Failed to connect to Telegram', { error: err.message });
    process.exit(1);
  }

  while (true) {
    try {
      const res = await fetchUrl(`${API}/getUpdates?offset=${offset}&timeout=30&allowed_updates=message`);
      const data = JSON.parse(res.body);

      if (data.ok && data.result.length > 0) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          processUpdate(update).catch(err =>
            logger.error('Update handler error', { error: err.message })
          );
        }
      }
    } catch (err) {
      logger.error('Polling error', { error: err.message });
      await sleep(5000);
    }
  }
}

startPolling();
