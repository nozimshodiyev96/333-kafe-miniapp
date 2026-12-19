// POST /api/bot — Telegram webhook
//  /start, /menu   → kafe banneri + "Menyu" tugmasi (Mini App)
//  /id             → shu chat ID sini ko'rsatadi (ORDERS_CHAT_ID ni topish uchun)
//  holat tugmalari → xodim bosganda mijozga xabar boradi (qabul / yo'lda / yakunlandi / bekor)
const L = require('./_lib');

function welcome(base) {
  return {
    photo: base + '/img/banner.jpg',
    caption:
      `Assalomu alaykum! 👋\n\n<b>${L.C.cafeName} Kafe</b> — ${L.C.slogan.uz.toLowerCase()}.\n` +
      `Buyurtma berish uchun quyidagi tugmani bosing 👇\n` +
      `──\n` +
      `Здравствуйте! 👋\n\n<b>${L.C.cafeName} Kafe</b> — ${L.C.slogan.ru.toLowerCase()}.\n` +
      `Чтобы сделать заказ, нажмите кнопку ниже 👇\n\n` +
      `📞 ${L.C.phone}  ·  🛵 Dastavka / Доставка`,
    parse_mode: 'HTML',
    reply_markup: { inline_keyboard: [[{ text: '🍔 Buyurtma berish · Заказать', web_app: { url: base + '/' } }]] }
  };
}

async function onMessage(msg, base) {
  const text = (msg.text || '').trim();
  const cmd = text.split(/[\s@]/)[0].toLowerCase();
  if (cmd === '/id') {
    return L.tg('sendMessage', {
      chat_id: msg.chat.id, parse_mode: 'HTML',
      text: `Chat ID: <code>${msg.chat.id}</code>\n\nBuyurtmalar shu guruhga tushishi uchun bu raqamni Vercel'da <b>ORDERS_CHAT_ID</b> ga yozing.`
    });
  }
  if (msg.chat.type !== 'private') return; // guruhlarda boshqa xabarlarga javob bermaymiz
  if (cmd === '/start' || cmd === '/menu' || text) {
    try { return await L.tg('sendPhoto', { chat_id: msg.chat.id, ...welcome(base) }); }
    catch { const w = welcome(base); return L.tg('sendMessage', { chat_id: msg.chat.id, text: w.caption, parse_mode: 'HTML', reply_markup: w.reply_markup }); }
  }
}

async function onCallback(cq) {
  const data = cq.data || '';
  if (data === 'noop') return L.tg('answerCallbackQuery', { callback_query_id: cq.id });
  const m = /^s:([arcd]):(\d+):([A-Z0-9]+):([ur])([pd])$/.exec(data);
  const envChat = String(process.env.ORDERS_CHAT_ID || '');
  const ordersChat = await L.ordersChat().catch(() => envChat);
  const chatId = cq.message ? String(cq.message.chat.id) : '';
  if (!m || !cq.message || (chatId !== ordersChat && chatId !== envChat)) {
    return L.tg('answerCallbackQuery', { callback_query_id: cq.id, text: 'Ruxsat yo\'q' });
  }
  const [, code, userId, orderId, l, t] = m;
  const lang = l === 'r' ? 'ru' : 'uz';
  const st = L.STATUS[code];
  await L.tg('editMessageReplyMarkup', {
    chat_id: cq.message.chat.id, message_id: cq.message.message_id,
    reply_markup: L.staffKeyboard(code, userId, orderId, lang, t === 'p' ? 'pickup' : 'delivery')
  }).catch(() => {});
  let note = 'Mijozga xabar yuborildi';
  await L.tg('sendMessage', { chat_id: userId, text: st[lang](orderId, t), parse_mode: 'HTML' })
    .catch(() => { note = 'Holat saqlandi (mijozga yuborib bo\'lmadi)'; });
  const by = cq.from.first_name || cq.from.username || '';
  await L.tg('sendMessage', {
    chat_id: cq.message.chat.id, reply_to_message_id: cq.message.message_id,
    text: `#${orderId}: ${st.label}${by ? ' — ' + L.esc(by) : ''}`, parse_mode: 'HTML', disable_notification: true
  }).catch(() => {});
  return L.tg('answerCallbackQuery', { callback_query_id: cq.id, text: note });
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).send('ok');
  const token = process.env.BOT_TOKEN;
  if (!token) return res.status(500).send('not configured');
  if (req.headers['x-telegram-bot-api-secret-token'] !== L.webhookSecret(token)) return res.status(401).send('unauthorized');
  let u = req.body;
  if (typeof u === 'string') { try { u = JSON.parse(u); } catch { u = {}; } }
  try {
    if (u.message) await onMessage(u.message, L.baseUrl(req));
    else if (u.callback_query) await onCallback(u.callback_query);
  } catch (e) { console.error(e); }
  return res.status(200).send('ok'); // Telegram qayta yubormasligi uchun doim 200
}

module.exports = handler;
