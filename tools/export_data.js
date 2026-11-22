// Экспорт контента веб-версии (js/data.js) в tools/_data.json для сборки PPTX — один источник фактов
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../Red_Bull_Racing_Web/js/data.js'), 'utf8'), ctx);
const D = ctx.window.DATA;
D.current = [
  { first: 'Макс', last: 'Ферстаппен', no: '3', nat: 'Нидерланды · 29 лет', img: 'drv_verstappen_2026.jpg',
    facts: [['Титулы', '4-кратный чемпион мира (2021–2024)'], ['Победы за команду', '71 — по итогам сезона 2025'], ['В Red Bull Racing', 'с 2016 года · №1 сменил на №3 в 2026-м']] },
  { first: 'Исак', last: 'Хаджар', no: '6', nat: 'Франция · 22 года', img: 'drv_hadjar_2026.jpg',
    facts: [['Дебют в Формуле 1', '2025 — Racing Bulls'], ['Первый подиум', '3-е место, Гран-при Нидерландов 2025'], ['В Red Bull Racing', 'с 2026 года — сменил Юки Цуноду']] }
];
fs.writeFileSync(path.join(__dirname, '_data.json'), JSON.stringify(D, null, 1));
console.log('ok', Object.keys(D));
