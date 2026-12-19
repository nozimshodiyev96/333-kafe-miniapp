// POST /api/order — Mini App'dan kelgan buyurtmani qabul qiladi
// 1) Telegram imzosini tekshiradi  2) narxlarni menu.js dan qayta hisoblaydi
// 3) xodimlar guruhiga holat tugmalari bilan yuboradi  4) mijozga tasdiq jo'natadi
const L = require('./_lib');


const clip = (s, n) => String(s ?? '').trim().slice(0, n);

function buildOrder(raw) {
  const lines = [];
  let sub = 0;
  for (const it of Array.isArray(raw.items) ? raw.items.slice(0, 60) : []) {
    const l = L.findLine(it && it.key);
    const q = Math.min(50, Math.max(0, parseInt(it && it.qty, 10) || 0));
    if (!l || !q) continue;
    lines.push({ ...l, qty: q, sum: l.price * q });
    sub += l.price * q;
  }
  if (!lines.length) throw new Error('empty_order');
  if (L.C.minOrder && sub < L.C.minOrder) throw new Error('below_min_order');
  const type = raw.type === 'pickup' ? 'pickup' : 'delivery';
  const fee = L.deliveryFee(type, sub);
  const digits = String(raw.phone || '').replace(/\D/g, '');
  if (!(/^998\d{9}$/.test(digits) || /^\d{9}$/.test(digits))) throw new Error('bad_phone');
  const name = clip(raw.name, 60);
  if (!name) throw new Error('bad_name');
  let loc = null;
  if (raw.loc && Number.isFinite(+raw.loc.lat) && Number.isFinite(+raw.loc.lon)) loc = { lat: +raw.loc.lat, lon: +raw.loc.lon };
  const address = type === 'delivery' ? clip(raw.address, 300) : '';
  if (type === 'delivery' && address.length < 4 && !loc) throw new Error('bad_address');
  return {
    lines, sub, fee, total: sub + (fee || 0), type, loc, name, address,
    phone: '+' + (digits.length === 9 ? '998' + digits : digits),
    comment: clip(raw.comment, 300),
    lang: raw.lang === 'ru' ? 'ru' : 'uz'
  };
}

function staffMessage(o, id, user) {
  const cur = L.C.currency.uz;
  const who = user && user.username ? '@' + L.esc(user.username) : `<a href="tg://user?id=${user && user.id}">profil</a>`;
  const t = new Date().toLocaleTimeString('uz-UZ', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' });
  return [
    `🆕 <b>Yangi buyurtma #${id}</b>  ·  ${t}`,
    '',
    `👤 ${L.esc(o.name)}  ·  ${who}`,
    `📞 ${L.esc(o.phone)}`,
    o.type === 'delivery' ? '🛵 <b>Yetkazib berish</b>' : '🏃 <b>Olib ketish</b>',
    o.address ? `📍 ${L.esc(o.address)}` : '',
    o.loc ? `🗺 <a href="https://maps.google.com/?q=${o.loc.lat},${o.loc.lon}">Xaritada ochish</a>` : '',
    '💳 To\'lov va dastavka: operator bilan',
    '━━━━━━━━━━━━━━',
    ...o.lines.map((l) => `${l.qty} ${L.unitLabel(l.item)} × ${L.esc(L.lineName(l))} — ${L.fmt(l.sum)}`),
    '━━━━━━━━━━━━━━',
    o.type === 'delivery' ? `Yetkazib berish: ${o.fee === null ? 'kelishiladi' : o.fee ? L.fmt(o.fee) + ' ' + cur : 'bepul'}` : '',
    `<b>Jami: ${L.fmt(o.total)} ${cur}</b>`,
    o.comment ? `\n💬 <i>${L.esc(o.comment)}</i>` : ''
  ].filter(Boolean).join('\n');
}

function customerMessage(o, id) {
  const ru = o.lang === 'ru';
  const cur = L.C.currency[o.lang];
  const items = o.lines.map((l) => `• ${l.qty} ${L.unitLabel(l.item, o.lang)} × ${L.esc(L.lineName(l, o.lang))}`).join('\n');
  const op = L.C.operator ? '@' + L.C.operator + ' · ' : '';
  const feeNote = ru
    ? `\n\n<i>По оплате${o.type === 'delivery' ? ' и стоимости доставки' : ''} обращайтесь: ${op}${L.C.phone}</i>`
    : `\n\n<i>To'lov${o.type === 'delivery' ? ' va yetkazib berish narxi' : ''} bo'yicha murojaat: ${op}${L.C.phone}</i>`;
  return ru
    ? `✅ Заказ <b>#${id}</b> получен!\n\n${items}\n\nСумма: <b>${L.fmt(o.total)} ${cur}</b>${feeNote}\n\nОператор скоро свяжется с вами. Здесь вы будете получать статус заказа.`
    : `✅ Buyurtma <b>#${id}</b> qabul qilindi!\n\n${items}\n\nSumma: <b>${L.fmt(o.total)} ${cur}</b>${feeNote}\n\nOperator tez orada bog'lanadi. Buyurtma holati shu yerga yuboriladi.`;
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  const { BOT_TOKEN, ORDERS_CHAT_ID } = process.env;
  if (!BOT_TOKEN || !ORDERS_CHAT_ID) return res.status(500).json({ ok: false, error: 'server_not_configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const user = L.verifyInitData(body && body.initData, BOT_TOKEN);
  if (!user) return res.status(401).json({ ok: false, error: 'bad_init_data' });

  let order;
  try { order = buildOrder((body && body.order) || {}); }
  catch (e) { return res.status(400).json({ ok: false, error: e.message }); }

  const id = Date.now().toString(36).slice(-5).toUpperCase();
  const staffMsg = (chatId) => L.tg('sendMessage', {
    chat_id: chatId, text: staffMessage(order, id, user), parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: user.id ? L.staffKeyboard(null, user.id, id, order.lang, order.type) : undefined
  });
  try {
    try {
      await staffMsg(await L.ordersChat());
    } catch (e) {
      // guruh shu payt supergroupga aylangan bo'lsa — yangi ID bilan qayta yuboramiz
      if (e.params && e.params.migrate_to_chat_id) {
        L.setOrdersChat(e.params.migrate_to_chat_id);
        console.warn('ORDERS_CHAT_ID yangi ID:', e.params.migrate_to_chat_id);
        await staffMsg(e.params.migrate_to_chat_id);
      } else throw e;
    }
  } catch (e) {
    console.error(e);
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
  if (user.id) {
    await L.tg('sendMessage', { chat_id: user.id, text: customerMessage(order, id), parse_mode: 'HTML' }).catch(() => {});
  }
  return res.status(200).json({ ok: true, orderId: id });
}

module.exports = handler;
module.exports.buildOrder = buildOrder;
module.exports.staffMessage = staffMessage;
module.exports.customerMessage = customerMessage;
