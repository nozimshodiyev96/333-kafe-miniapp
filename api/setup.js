// GET /api/setup — botni bir marta sozlash (deploydan keyin brauzerda oching)
// Webhook, "Menyu" tugmasi, buyruqlar va bot tavsifini o'rnatadi. Qayta ochish xavfsiz (natija o'zgarmaydi).
const L = require('./_lib');

async function handler(req, res) {
  const token = process.env.BOT_TOKEN;
  if (!token) return res.status(500).json({ ok: false, error: 'BOT_TOKEN sozlanmagan' });
  const base = L.baseUrl(req);
  const steps = {};
  const run = async (name, method, params) => {
    try { await L.tg(method, params); steps[name] = 'ok'; } catch (e) { steps[name] = String(e.message); }
  };
  let me = null;
  try { me = await L.tg('getMe'); } catch (e) { return res.status(500).json({ ok: false, error: 'Token noto\'g\'ri: ' + e.message }); }

  await run('webhook', 'setWebhook', {
    url: base + '/api/bot', secret_token: L.webhookSecret(token),
    allowed_updates: ['message', 'callback_query'], drop_pending_updates: true
  });
  await run('menuButton', 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Menyu', web_app: { url: base + '/' } } });
  await run('commands', 'setMyCommands', { commands: [{ command: 'start', description: 'Menyu · Меню' }] });
  await run('commandsRu', 'setMyCommands', { commands: [{ command: 'start', description: 'Меню' }], language_code: 'ru' });
  await run('description', 'setMyDescription', {
    description: `${L.C.cafeName} Kafe — ${L.C.slogan.uz}.\nShourma, lavash, xot-dog, shashliklar.\n🛵 Yetkazib berish xizmati mavjud.\n📞 ${L.C.phone}\n\n"Start" ni bosing va Mini App orqali buyurtma bering!`
  });
  await run('descriptionRu', 'setMyDescription', {
    language_code: 'ru',
    description: `${L.C.cafeName} Kafe — ${L.C.slogan.ru}.\nШаурма, лаваш, хот-доги, шашлыки.\n🛵 Есть доставка.\n📞 ${L.C.phone}\n\nНажмите «Старт» и закажите через Mini App!`
  });
  await run('shortDescription', 'setMyShortDescription', {
    short_description: `${L.C.cafeName} Kafe · Fast food va shashliklar · Dastavka ${L.C.phone}`
  });

  const ok = Object.values(steps).every((v) => v === 'ok');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(ok ? 200 : 500).send(JSON.stringify({
    ok, bot: '@' + me.username, miniAppUrl: base + '/', ordersChatConfigured: !!process.env.ORDERS_CHAT_ID, steps
  }, null, 2));
}

module.exports = handler;
