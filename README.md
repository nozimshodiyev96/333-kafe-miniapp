# 333 Kafe — Telegram Mini App

Mijoz botni ochadi → **Menyu** tugmasi → taom va o'lchamni tanlaydi → buyurtma beradi.
Buyurtma xodimlar guruhiga tushadi. Xodim tugmani bosadi (✅ Qabul / 🛵 Yo'lda / 🏁 Yakunlandi / ❌ Bekor), mijozga esa avtomatik xabar boradi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `index.html` | Mini App (UZ/RU, 333 Kafe brend dizayni) |
| `menu.js` | **Menyu, narxlar, telefon, sozlamalar** — faqat shuni tahrirlaysiz |
| `img/` | Taom rasmlari (reklama videosidan) va bot banneri |
| `api/order.js` | Buyurtmani tekshiradi, guruhga va mijozga yuboradi |
| `api/bot.js` | Bot: `/start` banneri, `/id`, buyurtma holati tugmalari |
| `api/setup.js` | Botni bir marta avtomatik sozlaydi |

## Ishga tushirish

### 1. Bot
@BotFather → `/newbot` → nomi `333 Kafe`, username masalan `kafe333_bot`.
Token — botning paroli. Uni faqat Vercel sozlamasiga yozing, hech kimga yubormang.

### 2. Vercel'ga joylash (bepul)
1. vercel.com → GitHub bilan kiring → shu papkani GitHub repo qilib **Import** qiling
2. **Settings → Environment Variables**:
   - `BOT_TOKEN` = BotFather bergan token
3. **Deploy** → manzil olasiz, masalan `https://kafe333.vercel.app`

### 3. Botni avtomatik sozlash
Brauzerda oching: `https://kafe333.vercel.app/api/setup`
`"ok": true` chiqsa: webhook, **Menyu** tugmasi, bot tavsifi va buyruqlar o'rnatildi.

### 4. Buyurtmalar guruhi
1. Telegram'da xodimlar uchun guruh oching va botni qo'shing
2. Guruhga `/id` yozing → bot `-100…` raqamini yuboradi
3. Vercel → Environment Variables → `ORDERS_CHAT_ID` = shu raqam → **Redeploy**

### 5. Sinov
Botga `/start` → **Buyurtma berish** → buyurtma → guruhda xabar va tugmalar paydo bo'ladi.

## Menyuni o'zgartirish (`menu.js`)
- `price: 45000`: narx. `price: null` bo'lsa, taom "Narxi tez orada" bo'lib turadi va buyurtma qilinmaydi.
- `variants`: o'lchamlar yoki turlar, har birining o'z narxi bilan (Kichik / O'rta / Katta).
- `unit: 'kg'` yoki `'portion'`: narx kilogramm yoki porsiya uchun.
- `deliveryFee`: yetkazib berish narxi. `null` bo'lsa, "Kelishiladi" deb ko'rinadi.
- `minOrder`: minimal buyurtma summasi. `0` bo'lsa, cheklov yo'q.

O'zgartirgach GitHub'ga yuklang, Vercel saytni avtomatik yangilaydi.

## Xavfsizlik
- Har bir buyurtmaning Telegram imzosi tekshiriladi. Soxta so'rovlar rad etiladi.
- Narxlar serverda qayta hisoblanadi, mijoz ularni o'zgartira olmaydi.
- Webhook maxfiy kalit bilan himoyalangan.
- Holat tugmalari faqat buyurtmalar guruhida ishlaydi.
- Token faqat Vercel sozlamasida saqlanadi, kodda yo'q.
