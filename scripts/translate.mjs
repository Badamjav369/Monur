// Англи хувилбар нь дутуу бараа, ангиллыг автоматаар орчуулж бөглөнө (Workers AI). Гараар бичсэнийг хөндөхгүй.
// Ажиллуулах (PowerShell):  $env:ADMIN_EMAIL="..."; $env:ADMIN_PASSWORD="..."; npm run translate:live
// Локал: npm run translate (npm run dev асаалттай үед)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LIVE = 'https://monur.badamjav070.workers.dev';
const SITE = (process.env.SITE || (process.argv.includes('--live') ? LIVE : 'http://localhost:5173')).replace(/\/$/, '');
const dev = {};
if (/localhost|127\.0\.0\.1/.test(SITE)) {
  try { for (const l of readFileSync(fileURLToPath(new URL('../backend/.dev.vars', import.meta.url)), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) dev[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); } } catch {}
}
const email = process.env.ADMIN_EMAIL || dev.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD || dev.ADMIN_PASSWORD;
if (!email || !password) { console.error('ADMIN_EMAIL, ADMIN_PASSWORD тавина уу'); process.exit(1); }

const call = async (path, token, body) => {
  const res = await fetch(SITE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body ?? {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} → ${res.status} ${JSON.stringify(data)}`);
  return data;
};

const { token } = await call('/api/auth/login', null, { email, password });
for (let round = 1; round <= 60; round++) {
  const { left, done } = await call('/api/admin/translate-missing', token);
  console.log(`#${round}: орчуулсан ${done}, үлдсэн ${left}`);
  if (left === 0 && done < 40) break;
}
console.log('Дууссан. Сайтыг шинэчлээд English горимд шалгана уу.');
