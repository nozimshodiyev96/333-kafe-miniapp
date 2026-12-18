// =====================================================================
//  333 KAFE — MENYU VA SOZLAMALAR
//  Menyu, narx va sozlamalarni faqat shu faylda o'zgartirasiz.
//  Server (api/) ham narxlarni shu fayldan oladi: mijoz narxni o'zgartira olmaydi.
//  Taomlar va narxlar 333 Kafe reklama videosidan olingan.
//  price: null  →  "Narxi tez orada" (buyurtma qilib bo'lmaydi). Narxini yozsangiz, darhol sotuvga chiqadi.
// =====================================================================
const MENU = {
  config: {
    cafeName: '333',
    slogan: { uz: "Mazali taomlar · Sifatli mahsulot", ru: 'Вкусные блюда · Качественные продукты' },
    phone: '+998 93 233 26 18',
    operator: 'Temur_treade',  // to'lov va dastavka bo'yicha murojaat qilinadigan Telegram username (@ belgisisiz)
    currency: { uz: "so'm", ru: 'сум' },
    deliveryFee: null,       // yetkazib berish narxi; null = "operator bilan kelishiladi"
    freeDeliveryFrom: 0,     // shu summadan yetkazib berish bepul (0 = o'chirilgan)
    minOrder: 0,             // minimal buyurtma summasi (0 = cheklov yo'q)
    orderEndpoint: '/api/order'
  },

  categories: [
    { id: 'fastfood', uz: 'Fast food',      ru: 'Фаст-фуд',      icon: '🌯' },
    { id: 'shashlik', uz: 'Shashliklar',    ru: 'Шашлыки',       icon: '🔥' },
    { id: 'meat',     uz: "Go'sht va farsh", ru: 'Мясо и фарш',  icon: '🥩' },
    { id: 'drinks',   uz: 'Ichimliklar',    ru: 'Напитки',       icon: '🥤' }
  ],

  // unit: 'kg' | 'portion' | undefined (dona)
  // variants: o'lcham yoki tur tanlovi; har birining o'z narxi bor
  items: [
    { id: 'shourma', cat: 'fastfood', img: 'img/shourma.jpg', tag: 'hit',
      uz: 'Shourma', ru: 'Шаурма',
      desc_uz: 'Mazasi ajoyib!', desc_ru: 'Потрясающий вкус!',
      variants: [
        { id: 's', uz: 'Kichik', ru: 'Маленькая', price: 25000 },
        { id: 'm', uz: "O'rta",  ru: 'Средняя',   price: 30000 },
        { id: 'l', uz: 'Katta',  ru: 'Большая',   price: 35000 }
      ] },
    { id: 'lavash', cat: 'fastfood', img: 'img/lavash.jpg', tag: '',
      uz: 'Lavash', ru: 'Лаваш',
      desc_uz: '3 xil bor — mazasi ajoyib!', desc_ru: '3 вида — потрясающий вкус!',
      variants: [
        { id: 's', uz: 'Kichik', ru: 'Маленький', price: 25000 },
        { id: 'm', uz: "O'rta",  ru: 'Средний',   price: 30000 },
        { id: 'l', uz: 'Katta',  ru: 'Большой',   price: 35000 }
      ] },
    { id: 'hotdog', cat: 'fastfood', img: 'img/hotdog.jpg', tag: '',
      uz: 'Xot-dog', ru: 'Хот-дог',
      desc_uz: 'Endi yanada mazali!', desc_ru: 'Теперь ещё вкуснее!',
      variants: [
        { id: 's', uz: 'Oddiy', ru: 'Обычный', price: 12000 },
        { id: 'l', uz: 'Katta', ru: 'Большой', price: 15000 }
      ] },

    { id: 'ordak-shashlik', cat: 'shashlik', img: 'img/ordak_shashlik.jpg', tag: 'hit', unit: 'portion',
      uz: "O'rdak shashlik", ru: 'Шашлык из утки',
      desc_uz: "Cho'g'da pishgan, mazasi ajoyib!", desc_ru: 'Приготовлен на углях, потрясающий вкус!',
      price: 45000 },
    { id: 'qiyma-shashlik', cat: 'shashlik', img: 'img/qiyma_shashlik.jpg', tag: '', unit: 'portion',
      uz: 'Qiyma shashlik', ru: 'Люля-кебаб',
      desc_uz: "Shirali va to'yimli!", desc_ru: 'Сочный и сытный!',
      price: 45000 },
    { id: 'ordak-marinad', cat: 'shashlik', img: 'img/ordak_marinad.jpg', tag: '', unit: 'kg',
      uz: "O'rdak shashlik marinovkasi", ru: 'Маринад для шашлыка из утки',
      desc_uz: "Uyda pishirish uchun tayyor marinovka qilingan o'rdak go'shti",
      desc_ru: 'Замаринованная утка — готова к жарке дома',
      price: 50000 },

    { id: 'ordak-goshti', cat: 'meat', img: 'img/ordak_goshti.jpg', tag: '', unit: 'kg',
      uz: "O'rdak go'shti", ru: 'Мясо утки',
      desc_uz: 'Sifatli va toza mahsulot!', desc_ru: 'Качественный и чистый продукт!',
      price: 40000 },
    { id: 'qiyma-farsh', cat: 'meat', img: 'img/farsh.jpg', tag: '', unit: 'kg',
      uz: 'Qiyma shashlik farshi', ru: 'Фарш для люля-кебаба',
      desc_uz: 'Sifatli va mazali!', desc_ru: 'Качественный и вкусный!',
      price: 100000 },

    { id: 'coffee', cat: 'drinks', img: 'img/coffee.jpg', tag: '',
      uz: 'Coffee', ru: 'Кофе',
      desc_uz: "Issiq va xushbo'y qahva!", desc_ru: 'Горячий ароматный кофе!',
      price: null },
    { id: 'cold-drinks', cat: 'drinks', img: 'img/drinks.jpg', tag: '',
      uz: 'Muzdek ichimliklar', ru: 'Холодные напитки',
      desc_uz: 'Cola · Fanta · Pepsi', desc_ru: 'Cola · Fanta · Pepsi',
      variants: [
        { id: 'cola',  uz: 'Cola',  ru: 'Cola',  price: null },
        { id: 'fanta', uz: 'Fanta', ru: 'Fanta', price: null },
        { id: 'pepsi', uz: 'Pepsi', ru: 'Pepsi', price: null }
      ] }
  ]
};

if (typeof module !== 'undefined' && module.exports) module.exports = MENU;
else window.MENU = MENU;
