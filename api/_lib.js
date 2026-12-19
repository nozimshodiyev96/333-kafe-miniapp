// Umumiy yordamchi funksiyalar (Vercel "_" bilan boshlangan faylni alohida endpoint qilmaydi)
const crypto = require('node:crypto');
const MENU = require('../menu.js');
const C = MENU.config;

// ---------- Telegram initData imzosini tekshirish ----------
function verifyInitData(initData, token, maxAgeSec = 24 * 3600) {
  if (!initData || !token) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheck = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheck).digest('hex');
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try { return JSON.parse(params.get('user') || '{}'); } catch { return {}; }
}

// Webhook so'rovlari haqiqatan Telegram'dan kelganini tekshirish uchun maxfiy kalit (tokendan hosil qilinadi)
const webhookSecret = (token) => crypto.createHash('sha256').update('333-webhook:' + token).digest('hex').slice(0, 48);

// ---------- Menyu ----------
function findLine(key) {
  const [id, vid] = String(key || '').split('|');
  const item = MENU.items.find((i) => i.id === id);
  if (!item) return null;
  let price = item.price, variant = null;
  if (item.variants) {
    variant = item.variants.find((v) => v.id === vid);
    if (!variant) return null;
    price = variant.price;
  } else if (vid) return null;
  if (typeof price !== 'number' || !(price > 0)) return null;
  return { item, variant, price };
}
const lineName = (l, lang = 'uz') =>
  (l.item[lang] || l.item.uz) + (l.variant ? ' · ' + (l.variant[lang] || l.variant.uz) : '');
const UNITS = { kg: { uz: 'kg', ru: 'кг' }, portion: { uz: 'porsiya', ru: 'порц.' }, _: { uz: 'ta', ru: 'шт' } };
const unitLabel = (item, lang = 'uz') => (UNITS[item.unit] || UNITS._)[lang];

function deliveryFee(type, sub) {
  if (type !== 'delivery') return 0;
  if (C.freeDeliveryFrom && sub >= C.freeDeliveryFrom) return 0;
  return typeof C.deliveryFee === 'number' ? C.deliveryFee : null; // null = kelishiladi
}

// ---------- Formatlash ----------
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ---------- Telegram Bot API ----------
async function tg(method, params) {
  const token = process.env.BOT_TOKEN;
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params || {})
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) {
    const err = new Error(`${method}: ${j.description || r.status}`);
    err.params = j.parameters || {};
    throw err;
  }
  return j.result;
}

// Buyurtmalar guruhi ID si. Guruh "supergroup"ga aylansa (masalan, a'zo qo'shilganda),
// Telegram yangi ID beradi — bu funksiya uni avtomatik topadi va eslab qoladi.
let ordersChatCache = null;
async function ordersChat() {
  if (ordersChatCache) return ordersChatCache;
  const id = String(process.env.ORDERS_CHAT_ID || '');
  try {
    const chat = await tg('getChat', { chat_id: id });
    // Oddiy guruh supergroupga aylangan bo'lsa ham getChat ishlayveradi;
    // haqiqiy holatni yuborish urinishi (typing) ko'rsatadi.
    if (chat && chat.type === 'group') await tg('sendChatAction', { chat_id: id, action: 'typing' });
    ordersChatCache = id;
  } catch (e) {
    if (e.params && e.params.migrate_to_chat_id) {
      ordersChatCache = String(e.params.migrate_to_chat_id);
      console.warn('ORDERS_CHAT_ID guruhi supergroupga aylangan. Yangi ID:', ordersChatCache);
    } else {
      throw e;
    }
  }
  return ordersChatCache;
}
function setOrdersChat(id) { ordersChatCache = String(id); }

function baseUrl(req) {
  if (process.env.WEBAPP_URL) return process.env.WEBAPP_URL.replace(/\/+$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
}

// ---------- Buyurtma holatlari ----------
const STATUS = {
  a: { btn: '✅ Qabul qilish', label: '✅ Qabul qilindi',
       uz: (id) => `✅ Buyurtmangiz <b>#${id}</b> qabul qilindi va tayyorlanmoqda.`,
       ru: (id) => `✅ Ваш заказ <b>#${id}</b> принят и готовится.` },
  r: { btn: "🛵 Yo'lda / Tayyor", label: "🛵 Yo'lda / Tayyor",
       uz: (id, t) => t === 'p' ? `🛍 Buyurtmangiz <b>#${id}</b> tayyor — olib ketishingiz mumkin!` : `🛵 Buyurtmangiz <b>#${id}</b> yo'lda!`,
       ru: (id, t) => t === 'p' ? `🛍 Ваш заказ <b>#${id}</b> готов — можно забирать!` : `🛵 Ваш заказ <b>#${id}</b> в пути!` },
  d: { btn: '🏁 Yakunlandi', label: '🏁 Yakunlandi',
       uz: (id) => `🏁 Buyurtma <b>#${id}</b> yakunlandi. Yoqimli ishtaha! ${C.cafeName} Kafe'ni tanlaganingiz uchun rahmat 🙏`,
       ru: (id) => `🏁 Заказ <b>#${id}</b> выполнен. Приятного аппетита! Спасибо, что выбрали ${C.cafeName} Kafe 🙏` },
  c: { btn: '❌ Bekor qilish', label: '❌ Bekor qilindi',
       uz: (id) => `❌ Buyurtma <b>#${id}</b> bekor qilindi. Savollar bo'lsa: ${C.phone}`,
       ru: (id) => `❌ Заказ <b>#${id}</b> отменён. Вопросы: ${C.phone}` }
};

// Xodimlar xabari ostidagi tugmalar. cb = "s:<holat>:<mijozId>:<buyurtmaId>:<til><tur>"
function staffKeyboard(current, userId, orderId, lang, type) {
  const tail = `${userId}:${orderId}:${lang === 'ru' ? 'r' : 'u'}${type === 'pickup' ? 'p' : 'd'}`;
  const b = (code) => ({ text: STATUS[code].btn, callback_data: `s:${code}:${tail}` });
  const rows = [];
  if (current) rows.push([{ text: 'Holat: ' + STATUS[current].label, callback_data: 'noop' }]);
  if (current === 'd' || current === 'c') return { inline_keyboard: rows };
  if (!current) rows.push([b('a'), b('c')]);
  else if (current === 'a') rows.push([b('r')], [b('d'), b('c')]);
  else if (current === 'r') rows.push([b('d'), b('c')]);
  return { inline_keyboard: rows };
}

module.exports = {
  MENU, C, verifyInitData, webhookSecret, findLine, lineName, unitLabel, deliveryFee,
  esc, fmt, tg, baseUrl, STATUS, staffKeyboard, ordersChat, setOrdersChat
};
