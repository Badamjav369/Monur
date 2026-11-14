// Жишээ өгөгдөл: ангилал + бараа (зураг: scripts/seed-images/N.jpg). Админаар нэвтэрч API-аар оруулна.
// Ажиллуулах (PowerShell):
//   Локал:  npm run seed            (npm run dev асаалттай, админ нууц үг backend/.dev.vars-аас)
//   Live:   $env:ADMIN_EMAIL="..."; $env:ADMIN_PASSWORD="..."; npm run seed:live
// Дахин ажиллуулахад байгаа ангилал/барааг (нэрээр) алгасна.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// `npm run seed` — локал (npm run dev асаалттай үед), `npm run seed:live` — deploy хийсэн сайт
const LIVE = 'https://monur.badamjav070.workers.dev';
const SITE = (process.env.SITE || (process.argv.includes('--live') ? LIVE : 'http://localhost:5173')).replace(/\/$/, '');
// Локал бол админы нэр, нууц үгийг backend/.dev.vars-аас авна
const dev = {};
if (/localhost|127\.0\.0\.1/.test(SITE)) {
  try { for (const l of readFileSync(fileURLToPath(new URL('../backend/.dev.vars', import.meta.url)), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) dev[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); } } catch { /* .dev.vars байхгүй */ }
}
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || dev.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || dev.ADMIN_PASSWORD;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) { console.error('ADMIN_EMAIL, ADMIN_PASSWORD тавина уу'); process.exit(1); }

const CATS = {
  sofa: { name: 'Буйдан', desc: 'Зөөлөн, гүн суудалтай, өдөр тутмын хэрэглээнд зориулсан.', hl: ['Өндөр нягтралтай хөөс', 'Салгаж угаах боломжтой бүрээс', 'Бат бөх модон хүрээ'], mat: [['Хүрээ', 'Хатуу мод'], ['Бүрээс', 'Boucle даавуу'], ['Дүүргэгч', 'Өндөр нягтралтай хөөс']], lead: [14, 21] },
  chair: { name: 'Сандал', desc: 'Тухтай суудал, цэвэрхэн дүрс. Өрөөний өнгө аясыг бүрдүүлнэ.', hl: ['Эргономик хэлбэр', 'Зөөлөн бүрээс', 'Тогтвортой хөл'], mat: [['Хүрээ', 'Хатуу мод'], ['Бүрээс', 'Boucle даавуу']], lead: [10, 14] },
  table: { name: 'Ширээ', desc: 'Байгалийн модны гадаргуутай, гар урлалын нарийн холболттой.', hl: ['Тусгай лак', 'Усанд тэсвэртэй гадаргуу', 'Бат бөх бүтэц'], mat: [['Гадаргуу', 'Хатуу мод, шилмүүст'], ['Лак', 'Усан суурьтай, бохирдолтоос хамгаалсан']], lead: [10, 14] },
  bed: { name: 'Ор', desc: 'Тайван нойрт зориулсан бат бөх хүрээ, зөөлөн толгойн хэсэгтэй.', hl: ['160×200 матрасанд тохирно', 'Хөндлөвч бүхий бат бөх суурь', 'Шуугиангүй холболт'], mat: [['Хүрээ', 'Хатуу мод'], ['Бүрээс', 'Boucle даавуу'], ['Суурь', 'Хөндлөвч, нарсан мод']], lead: [14, 28] },
  storage: { name: 'Шүүгээ, тавиур', desc: 'Орон зайг ухаалаг ашиглаж, гэрт эмх цэгц бий болгоно.', hl: ['Нарийн ажиллагаатай шургуулга', 'Хөнгөн хаагддаг хаалга', 'Тогтвортой бүтэц'], mat: [['Хүрээ', 'Хатуу мод'], ['Гадаргуу', 'Мод, лак']], lead: [10, 14] },
  light: { name: 'Гэрэлтүүлэг', desc: 'Дулаан гэрэл, цэвэрхэн дүрс. Өрөөнд тухтай уур амьсгал бүрдүүлнэ.', hl: ['Дулаан гэрэл', 'Эрчим хэмнэсэн LED-тэй тохирно', 'Хялбар угсрах'], mat: [['Суурь', 'Мод, чулуу'], ['Сүүдэр', 'Даавуу']], lead: [7, 10] },
};
const COLORS = [
  [{ id: 'cream', name: 'Cream', hex: '#e8dcc8' }, { id: 'walnut', name: 'Walnut', hex: '#7a4a2b' }],
  [{ id: 'oat', name: 'Oat', hex: '#d9c9ae' }, { id: 'oak', name: 'Oak', hex: '#b98a5a' }, { id: 'ivory', name: 'Ivory', hex: '#f1ead9' }],
];
const CARE = ['Зөөлөн, хуурай алчуураар арчина', 'Шууд нарны гэрлээс хол байлгана', 'Хүчтэй цэвэрлэгээний бодис хэрэглэхгүй'];

// [зураг, ангилал, нэр, үнэ, хуучин үнэ, товч тайлбар, жин кг]
const P = [
  [1, 'sofa', 'Нэг талдаа тавиуртай буйдан', 2890000, 0, 'Хажуугийн тавиуртай, нэг талдаа сунасан буйдан', 62],
  [2, 'sofa', 'Хоёр хүний буйдан', 2190000, 2490000, 'Зөөлөн суудалтай, хоёр хүний тохилог буйдан', 48],
  [20, 'sofa', 'Шезлонг буйдан', 1690000, 0, 'Тавиуртай, зөөлөн налуу шезлонг', 38],
  [21, 'sofa', 'Долгион хэлбэртэй шезлонг', 1950000, 0, 'Биеийн хэлбэрийг даган тохирдог шезлонг', 34],
  [17, 'chair', 'Гар бүхий зөөлөн сандал', 890000, 0, 'Модон гартай, зөөлөн суудалтай сандал', 12],
  [19, 'chair', 'Эргэдэг зөөлөн сандал', 1150000, 1290000, 'Бүрээстэй, эргэдэг суурьтай сандал', 22],
  [22, 'chair', 'Хэвтээ торны сандал', 1090000, 0, 'Модон торон хүрээтэй, тойрог сандал', 18],
  [23, 'chair', 'Тойрог сандал', 1190000, 0, 'Гүн суудалтай, тойрог хэлбэртэй сандал', 20],
  [15, 'chair', 'Сандал вандан', 690000, 0, 'Хоёр хүний суудалтай, модон хөлтэй вандан', 14],
  [12, 'chair', 'Бар сандал', 390000, 0, 'Дэнж ширээнд тохирсон, өндөр сандал', 7],
  [3, 'table', 'Ховилтой хөлтэй хоолны ширээ', 1490000, 0, 'Босоо ховил бүхий хөлтэй, тэгш өнцөгт ширээ', 45],
  [29, 'table', 'Дугуй хоолны ширээ', 1390000, 0, 'Багана хөлтэй, дугуй хоолны ширээ', 36],
  [9, 'table', 'Coffee table', 590000, 0, 'Дугуйрсан булантай, нам өндөртэй ширээ', 16],
  [18, 'table', 'Шургуулгатай бичгийн ширээ', 990000, 1190000, 'Жижиг тавиур, шургуулгатай бичгийн ширээ', 24],
  [30, 'table', 'Ажлын ширээ', 890000, 0, 'Минимал дүрстэй, шургуулгатай ажлын ширээ', 21],
  [14, 'bed', 'Босоо оёдолтой ор', 1890000, 0, 'Босоо оёдолтой, зөөлөн толгойн хэсэгтэй ор', 70],
  [24, 'bed', 'Дугуйрсан толгойтой ор', 2390000, 0, 'Хүрээгээр тойрсон, дугуйрсан толгойтой ор', 82],
  [25, 'bed', 'Намхан суурьтай ор', 2190000, 0, 'Намхан, өргөн суурьтай ор', 76],
  [26, 'bed', 'Торон толгойтой ор', 2290000, 0, 'Модон торон толгойтой, намхан ор', 74],
  [27, 'bed', 'Тэнгэр бүхий ор', 3290000, 3590000, 'Дөрвөн шонтой, хөшигтэй ор', 95],
  [28, 'bed', 'Зөөлөн ор', 2590000, 0, 'Хүрээгээр хүрээлсэн, өргөн зөөлөн ор', 88],
  [31, 'bed', 'Дугуй толгойтой ор', 2090000, 0, 'Дугуй толгойтой, цэвэрхэн дүрстэй ор', 68],
  [4, 'storage', 'Хувцасны шүүгээ', 1790000, 0, 'Гурван хаалгатай, доороо хоёр шургуулгатай шүүгээ', 85],
  [7, 'storage', 'Нээлттэй тавиур', 690000, 0, 'Модон хүрээтэй, нээлттэй тавиур', 28],
  [8, 'storage', 'Хувцасны тулгуур', 290000, 0, 'Модон хувцасны тулгуур, доороо тавиуртай', 9],
  [13, 'storage', '3 шургуулгатай шүүгээ', 790000, 0, 'Гурван өргөн шургуулгатай шүүгээ', 34],
  [16, 'storage', '5 шургуулгатай шүүгээ', 990000, 0, 'Таван шургуулгатай, өндөр шүүгээ', 42],
  [10, 'storage', 'Ор дэргэдэх тумб', 390000, 0, 'Нэг шургуулгатай, нээлттэй тавиуртай тумб', 14],
  [11, 'storage', 'Толь бүхий гоо сайхны ширээ', 890000, 0, 'Дугуй толь, шургуулгатай ширээ', 26],
  [5, 'light', 'Шалны гэрэл', 390000, 0, 'Нумарсан хүзүүтэй, даавуун сүүдэртэй гэрэл', 6],
  [6, 'light', 'Ширээний гэрэл', 190000, 0, 'Чулуун суурьтай, бөмбөлөг сүүдэртэй гэрэл', 4],
];

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(SITE + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  return data;
}
const img = (n) => 'data:image/jpeg;base64,' + readFileSync(fileURLToPath(new URL(`./seed-images/${n}.jpg`, import.meta.url))).toString('base64');

const { token } = await api('/api/auth/login', { method: 'POST', body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
const cat = await api('/api/catalog');
const ids = {};
for (const [key, c] of Object.entries(CATS)) {
  const found = cat.categories.find((x) => x.name === c.name);
  ids[key] = found ? found.id : (await api('/api/admin/categories', { method: 'POST', token, body: { name: c.name } })).category.id;
}
const have = new Set(cat.products.map((p) => p.name));
let n = 0;
for (const [i, key, name, price, oldPrice, summary, weight] of P) {
  if (have.has(name)) { console.log('алгасав:', name); continue; }
  const c = CATS[key];
  await api('/api/admin/products', {
    method: 'POST', token,
    body: {
      name, category: ids[key], price, oldPrice: oldPrice || '', summary, description: `${summary}. ${c.desc}`,
      highlights: c.hl, care: CARE, materials: c.mat.map(([label, value]) => ({ label, value })), weight,
      lead: { min: c.lead[0], max: c.lead[1] }, colors: COLORS[i % 2], image: img(i), photos: [], diagram: '',
    },
  });
  n++; console.log('нэмлээ:', name);
}
console.log(`Дууслаа: ${n} бараа нэмэгдлээ`);
