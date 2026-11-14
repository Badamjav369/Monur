import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/index.ts';
import { sqliteD1 } from './d1.ts';
import type { Env } from '../src/types.ts';

const newEnv = (): Env => ({ DB: sqliteD1(), DEV_MAIL_LINKS: '1', AUTH_SECRET: 'test-secret', ADMIN_EMAIL: 'Admin@Monur.mn', ADMIN_PASSWORD: 'admin-pass-1' });

async function call(env: Env, method: string, path: string, body?: unknown, token?: string) {
  const res = await handle(
    new Request(`http://api.test${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
  );
  return { status: res.status, data: (await res.json().catch(() => null)) as any, res };
}

const PASS = 'secret-pass-1';
const REG = { phone: '+976 9911-2233', address: 'УБ, СБД' };
/** Бүртгүүлэх (баталгаажаагүй) */
const registerRaw = (env: Env, email = 'bat@example.com', name = 'Бат') => call(env, 'POST', '/api/auth/register', { name, email, password: PASS, ...REG, accept: true });
const tokenOf = (link: string) => new URL(link, 'http://x').searchParams.get('token');
/** Бүртгүүлээд и-мэйлээ баталгаажуулсан хэрэглэгчийн token */
async function register(env: Env, email = 'bat@example.com', name = 'Бат'): Promise<string> {
  const reg = await registerRaw(env, email, name);
  return (await call(env, 'POST', '/api/auth/verify', { token: tokenOf(reg.data.devLink) })).data.token as string;
}

test('health + CORS preflight', async () => {
  const env = newEnv();
  assert.equal((await call(env, 'GET', '/api/health')).data.ok, true);
  const pre = await call(env, 'OPTIONS', '/api/me');
  assert.equal(pre.status, 204);
  assert.equal(pre.res.headers.get('access-control-allow-origin'), '*');
});

test('register creates a customer; login works with the same password, email is case-insensitive', async () => {
  const env = newEnv();
  const reg = await call(env, 'POST', '/api/auth/register', { name: 'Бат', email: 'Bat@Example.com', password: PASS, ...REG, accept: true });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.verified, false);
  assert.equal(reg.data.user.phone, REG.phone);
  assert.equal(reg.data.user.address, REG.address);
  assert.equal(reg.data.user.role, 'customer');
  assert.equal(reg.data.user.email, 'bat@example.com');
  assert.equal(JSON.stringify(reg.data).includes(PASS), false);

  const log = await call(env, 'POST', '/api/auth/login', { email: 'BAT@example.com', password: PASS });
  assert.equal(log.status, 200);
  assert.equal(log.data.user.id, reg.data.user.id);
});

test('register validation + duplicate email', async () => {
  const env = newEnv();
  const bad = await call(env, 'POST', '/api/auth/register', { name: '', email: 'nope', password: 'short', phone: 'abc', address: '' });
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.data.errors, { email: 'invalid', name: 'required', phone: 'invalid', address: 'required', password: 'too_short', accept: 'required' });
  assert.deepEqual((await call(env, 'POST', '/api/auth/register', { name: 'Бат', email: 'a@b.mn', password: PASS, accept: true })).data.errors, { phone: 'required', address: 'required' });
  // нөхцөлийг зөвшөөрөөгүй
  assert.deepEqual((await call(env, 'POST', '/api/auth/register', { name: 'Бат', email: 'a@b.mn', password: PASS, ...REG, accept: 'yes' })).data.errors, { accept: 'required' });
  await register(env);
  const dup = await call(env, 'POST', '/api/auth/register', { name: 'Өөр', email: 'bat@example.com', password: PASS, ...REG, accept: true });
  assert.equal(dup.status, 409);
  assert.equal(dup.data.errors.email, 'taken');
});

test('login rejects wrong password and unknown email with the same 401', async () => {
  const env = newEnv();
  await register(env);
  const wrong = await call(env, 'POST', '/api/auth/login', { email: 'bat@example.com', password: 'wrong-pass-1' });
  const none = await call(env, 'POST', '/api/auth/login', { email: 'nobody@example.com', password: PASS });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.data, none.data);
  assert.equal(none.status, 401);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: '', password: '' })).status, 400);
});

test('admin logs in with env email + password and gets role admin', async () => {
  const env = newEnv();
  const ok = await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'admin-pass-1' });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.role, 'admin');
  const again = await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'admin-pass-1' });
  assert.equal(again.data.user.id, ok.data.user.id);
  assert.equal((await call(env, 'GET', '/api/me', undefined, ok.data.token)).data.user.role, 'admin');
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'nope-nope-1' })).status, 401);
  // админы имэйлээр үйлчлүүлэгч бүртгүүлж болохгүй
  assert.equal((await call(env, 'POST', '/api/auth/register', { name: 'x', email: 'admin@monur.mn', password: PASS, ...REG, accept: true })).status, 409);
});

test('without ADMIN_* env nobody can log in as admin', async () => {
  const env: Env = { DB: sqliteD1(), DEV_MAIL_LINKS: '1', AUTH_SECRET: 'test-secret' };
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: '' })).status, 400);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'anything-1' })).status, 401);
});

test('/api/me needs a valid token', async () => {
  const env = newEnv();
  assert.equal((await call(env, 'GET', '/api/me')).status, 401);
  assert.equal((await call(env, 'GET', '/api/me', undefined, 'garbage.token')).status, 401);
  const token = await register(env);
  const forged = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA');
  assert.equal((await call(env, 'GET', '/api/me', undefined, forged)).status, 401);
  assert.equal((await call(env, 'GET', '/api/me', undefined, token)).data.user.name, 'Бат');
});

test('token signed with another secret is rejected', async () => {
  const env = newEnv();
  const token = await register(env);
  assert.equal((await call({ ...env, AUTH_SECRET: 'other' }, 'GET', '/api/me', undefined, token)).status, 401);
});

test('PUT /api/me updates profile but keeps the login email', async () => {
  const env = newEnv();
  const token = await register(env);
  const put = await call(env, 'PUT', '/api/me', { name: ' Бат-Эрдэнэ ', email: 'bat@example.com', phone: '+976 9911-2233', address: 'УБ, СБД' }, token);
  assert.equal(put.status, 200);
  const me = await call(env, 'GET', '/api/me', undefined, token);
  assert.deepEqual(
    { n: me.data.user.name, e: me.data.user.email, p: me.data.user.phone, a: me.data.user.address },
    { n: 'Бат-Эрдэнэ', e: 'bat@example.com', p: '+976 9911-2233', a: 'УБ, СБД' },
  );
  // имэйлийг энэ route-оор солих боломжгүй
  await call(env, 'PUT', '/api/me', { name: 'Бат', email: 'other@example.com', phone: '', address: '' }, token);
  assert.equal((await call(env, 'GET', '/api/me', undefined, token)).data.user.email, 'bat@example.com');
});

test('PUT /api/me validation errors', async () => {
  const env = newEnv();
  const token = await register(env);
  const bad = await call(env, 'PUT', '/api/me', { name: '', email: 'nope', phone: 'abc', address: 'x'.repeat(201) }, token);
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.data.errors, { name: 'required', email: 'invalid', phone: 'invalid', address: 'too_long' });
  assert.equal((await call(env, 'PUT', '/api/me', { name: 'Бат', email: '', phone: '', address: '' }, token)).status, 200);
});

test('Google sign-in: disabled without client id, creates/reuses a customer, rejects foreign tokens and admin email', async () => {
  const realFetch = globalThis.fetch;
  const google = (aud: string, email: string, verified = true) => async (url: any) => {
    const u = String(url);
    if (u.includes('tokeninfo')) return new Response(JSON.stringify({ aud }), { status: u.includes('bad-token') ? 400 : 200 });
    return new Response(JSON.stringify({ email, email_verified: verified, name: 'Гүгл Хэрэглэгч' }), { status: 200 });
  };
  try {
    const env = { ...newEnv(), GOOGLE_CLIENT_ID: 'client-1' };
    assert.equal((await call(newEnv(), 'POST', '/api/auth/google', { accessToken: 't' })).status, 503);

    globalThis.fetch = google('client-1', 'Person@Gmail.com') as any;
    // шинэ хэрэглэгч нөхцөлийг зөвшөөрөх ёстой
    assert.equal((await call(env, 'POST', '/api/auth/google', { accessToken: 't' })).data.error, 'terms_required');
    const a = await call(env, 'POST', '/api/auth/google', { accessToken: 't', accept: true });
    assert.equal(a.status, 200);
    assert.equal(a.data.user.verified, true);
    assert.equal(a.data.user.email, 'person@gmail.com');
    assert.equal(a.data.user.role, 'customer');
    const b = await call(env, 'POST', '/api/auth/google', { accessToken: 't' });
    assert.equal(b.data.user.id, a.data.user.id);

    globalThis.fetch = google('someone-elses-client', 'x@gmail.com') as any;
    assert.equal((await call(env, 'POST', '/api/auth/google', { accessToken: 't' })).status, 401);
    globalThis.fetch = google('client-1', 'x@gmail.com', false) as any;
    assert.equal((await call(env, 'POST', '/api/auth/google', { accessToken: 't' })).status, 401);
    globalThis.fetch = google('client-1', 'admin@monur.mn') as any;
    assert.equal((await call(env, 'POST', '/api/auth/google', { accessToken: 't' })).status, 401);
    assert.equal((await call(env, 'POST', '/api/auth/google', {})).status, 401);
  } finally {
    globalThis.fetch = realFetch;
  }
});

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const BASE = {
  name: 'Буйдан 05', category: '', price: 1_950_000, oldPrice: 2_200_000, summary: 'Зөөлөн буйдан', description: 'Өргөн суудалтай зөөлөн буйдан',
  highlights: ['Салдаг бүрээс', ''], care: ['Чийгтэй алчуураар арчина'],
  materials: [{ label: 'Хүрээ', value: 'Хатуу мод' }], weight: '60.55',
  lead: { min: 3, max: 5 },
  colors: [{ id: 'oat', name: 'Шаргал цагаан', hex: '#E4D9C5' }, { id: 'hex-b8603e', name: 'Тоосго', hex: '#b8603e' }],
  image: PNG, photos: [PNG, PNG], diagram: PNG,
};
const adminToken = async (env: Env) => (await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'admin-pass-1' })).data.token as string;
const makeCategory = async (env: Env, admin: string, name = 'Буйдан') => (await call(env, 'POST', '/api/admin/categories', { name }, admin)).data.category.id as string;
/** Админ + ангилал + түүнд тохирсон барааны өгөгдөл */
async function setup(env: Env) {
  const admin = await adminToken(env);
  return { admin, PRODUCT: { ...BASE, category: await makeCategory(env, admin) } };
}
/** Хоёр бараатай каталог: [буйдан (oat, hex-b8603e өнгөтэй), вандан] */
async function catalog(env: Env) {
  const { admin, PRODUCT } = await setup(env);
  const sofa = (await call(env, 'POST', '/api/admin/products', PRODUCT, admin)).data.product;
  const bench = (await call(env, 'POST', '/api/admin/products', { ...PRODUCT, name: 'Вандан 01', price: 400_000, oldPrice: '' }, admin)).data.product;
  return { admin, sofa, bench };
}

test('admin products: only admin creates/deletes; public list + images + diagram', async () => {
  const env = newEnv();
  const { admin, PRODUCT } = await setup(env);
  const customer = await register(env);

  assert.equal((await call(env, 'POST', '/api/admin/products', PRODUCT)).status, 401);
  assert.equal((await call(env, 'POST', '/api/admin/products', PRODUCT, customer)).status, 403);

  const bad = await call(env, 'POST', '/api/admin/products', {
    ...PRODUCT, name: '', price: -1, oldPrice: -5, summary: '', colors: [{ id: 'x', name: '', hex: 'red' }], image: 'nope', photos: [PNG, 'bad'], diagram: 'bad',
    materials: [], lead: { min: 5, max: 2 }, weight: '-3',
  }, admin);
  assert.equal(bad.status, 400);
  assert.equal((await call(env, 'POST', '/api/admin/products', { ...PRODUCT, category: 'k-missing' }, admin)).data.errors.category, 'invalid');
  assert.deepEqual(bad.data.errors, { name: 'required', price: 'invalid', oldPrice: 'invalid', summary: 'required', materials: 'required', weight: 'invalid', lead: 'invalid', colors: 'invalid', image: 'invalid', photos: 'invalid', diagram: 'invalid' });

  const made = await call(env, 'POST', '/api/admin/products', PRODUCT, admin);
  assert.equal(made.status, 201);
  const p = made.data.product;
  assert.equal(JSON.stringify(made.data).includes('base64'), false);
  assert.deepEqual([p.photos, p.diagram, p.highlights, p.colors[1].hex, p.weight, p.oldPrice, p.rating], [2, true, ['Салдаг бүрээс'], '#b8603e', 60.6, 2_200_000, { average: 0, count: 0 }]);

  const list = await call(env, 'GET', '/api/products');
  assert.deepEqual(list.data.products.map((x: any) => x.id), [p.id]);

  for (const path of ['image', 'image/1', 'image/2', 'diagram']) {
    const img = await call(env, 'GET', `/api/products/${p.id}/${path}`);
    assert.equal(img.status, 200, path);
    assert.equal(img.res.headers.get('content-type'), 'image/png');
  }
  assert.equal((await call(env, 'GET', `/api/products/${p.id}/image/3`)).status, 404);
  assert.equal((await call(env, 'GET', '/api/products/nope/image')).status, 404);

  // diagram ба нэмэлт зураггүй бараа
  const plain = await call(env, 'POST', '/api/admin/products', { ...PRODUCT, photos: [], diagram: undefined, oldPrice: '' }, admin);
  assert.equal(plain.status, 201);
  assert.deepEqual([plain.data.product.photos, plain.data.product.diagram, plain.data.product.oldPrice], [0, false, undefined]);
  assert.equal((await call(env, 'GET', `/api/products/${plain.data.product.id}/diagram`)).status, 404);

  assert.equal((await call(env, 'DELETE', `/api/admin/products/${p.id}`, undefined, customer)).status, 403);
  assert.equal((await call(env, 'DELETE', `/api/admin/products/${p.id}`, undefined, admin)).status, 200);
  assert.equal((await call(env, 'DELETE', `/api/admin/products/${p.id}`, undefined, admin)).status, 404);
  for (const path of ['image', 'image/1', 'image/2', 'diagram']) assert.equal((await call(env, 'GET', `/api/products/${p.id}/${path}`)).status, 404, path);
  assert.equal((await call(env, 'GET', '/api/products')).data.products.length, 1);
});

test('orders: name and price come from the database; admin lists newest first and updates status', async () => {
  const env = newEnv();
  const { admin, sofa, bench } = await catalog(env);
  const customer = await register(env);
  // үйлчлүүлэгчийн илгээсэн нэр, үнийг үл тооно
  const lines = [{ id: sofa.id, name: 'Хуурамч', price: 1, qty: 2, color: 'oat' }, { id: bench.id, qty: 1 }];

  assert.equal((await call(env, 'POST', '/api/orders', { lines })).status, 401);
  assert.equal((await call(env, 'POST', '/api/orders', { lines: [] }, customer)).status, 400);
  assert.equal((await call(env, 'POST', '/api/orders', { lines: [{ ...lines[0], qty: 0 }] }, customer)).status, 400);
  assert.equal((await call(env, 'POST', '/api/orders', { lines: [{ id: 'nope', qty: 1 }] }, customer)).status, 400);
  assert.equal((await call(env, 'POST', '/api/orders', { lines: [{ id: sofa.id, qty: 1, color: 'pink' }] }, customer)).status, 400);

  const first = await call(env, 'POST', '/api/orders', { lines }, customer);
  assert.equal(first.status, 201);
  assert.equal(first.data.order.total, 1_950_000 * 2 + 400_000);
  assert.deepEqual(first.data.order.lines.map((l: any) => [l.name, l.price]), [['Буйдан 05', 1_950_000], ['Вандан 01', 400_000]]);
  assert.equal(first.data.order.customer.phone, '+976 9911-2233');
  assert.equal(first.data.order.status, 'new');
  await new Promise((r) => setTimeout(r, 5));
  const second = await call(env, 'POST', '/api/orders', { lines: [lines[1]] }, customer);

  assert.equal((await call(env, 'GET', '/api/admin/orders', undefined, customer)).status, 403);
  const list = await call(env, 'GET', '/api/admin/orders', undefined, admin);
  assert.deepEqual(list.data.orders.map((o: any) => o.id), [second.data.order.id, first.data.order.id]);

  const done = await call(env, 'PUT', `/api/admin/orders/${first.data.order.id}`, { status: 'done' }, admin);
  assert.equal(done.data.order.status, 'done');
  assert.equal((await call(env, 'PUT', `/api/admin/orders/${first.data.order.id}`, { status: 'x' }, admin)).status, 400);
  assert.equal((await call(env, 'PUT', '/api/admin/orders/missing', { status: 'done' }, admin)).status, 404);
});

test('new order e-mails the admin (Resend) with escaped customer data', async () => {
  const realFetch = globalThis.fetch;
  const sent: any[] = [];
  globalThis.fetch = (async (url: any, init: any) => { sent.push({ url: String(url), body: JSON.parse(init.body) }); return new Response('{}', { status: 200 }); }) as any;
  try {
    const env = { ...newEnv(), RESEND_API_KEY: 'k', MAIL_FROM: 'monur <no-reply@monur.mn>', ORDER_NOTIFY_EMAIL: 'owner@example.com' };
    const { sofa } = await catalog(env);
    const reg = await call(env, 'POST', '/api/auth/register', { name: 'Бат <b>', email: 'bat@example.com', password: PASS, ...REG, accept: true });
    assert.equal(reg.data.devLink, undefined);
    const link = sent.find((m) => m.body.to === 'bat@example.com').body.html.match(/href="([^"]+)"/)[1];
    const token = (await call(env, 'POST', '/api/auth/verify', { token: tokenOf(link) })).data.token;

    assert.equal((await call(env, 'POST', '/api/orders', { lines: [{ id: sofa.id, qty: 1, color: 'hex-b8603e' }] }, token)).status, 201);
    const mail = sent.find((m) => m.body.to === 'owner@example.com');
    assert.ok(mail.url.includes('resend.com'));
    assert.match(mail.body.subject, /шинэ захиалга/);
    assert.ok(mail.body.html.includes('Бат &lt;b&gt;'));
    assert.ok(mail.body.html.includes('Тоосго'));
    assert.ok(mail.body.html.includes('1,950,000₮'));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('e-mail verification: unverified users cannot order; link works once; resend', async () => {
  const env = newEnv();
  const { sofa } = await catalog(env);
  const reg = await registerRaw(env);
  const token = reg.data.token;
  assert.equal((await call(env, 'POST', '/api/orders', { lines: [{ id: sofa.id, qty: 1 }] }, token)).data.error, 'unverified');
  const again = await call(env, 'POST', '/api/me/verify', undefined, token);
  assert.ok(again.data.devLink);
  // шинэ холбоос гарахад хуучин нь хүчингүй
  assert.equal((await call(env, 'POST', '/api/auth/verify', { token: tokenOf(reg.data.devLink) })).status, 400);
  const ok = await call(env, 'POST', '/api/auth/verify', { token: tokenOf(again.data.devLink) });
  assert.equal(ok.data.user.verified, true);
  assert.equal((await call(env, 'POST', '/api/auth/verify', { token: tokenOf(again.data.devLink) })).status, 400);
  assert.equal((await call(env, 'POST', '/api/orders', { lines: [{ id: sofa.id, qty: 1 }] }, token)).status, 201);
  assert.deepEqual((await call(env, 'POST', '/api/me/verify', undefined, token)).data, { ok: true, verified: true });
});

test('password change signs out other sessions (older tokens rejected)', async () => {
  const env = newEnv();
  const old = await register(env);
  await new Promise((r) => setTimeout(r, 1100)); // token-ий хугацаа секундээр
  const changed = await call(env, 'PUT', '/api/me/password', { current: PASS, next: 'new-pass-22' }, old);
  assert.equal((await call(env, 'GET', '/api/me', undefined, old)).status, 401);
  assert.equal((await call(env, 'GET', '/api/me', undefined, changed.data.token)).status, 200);
});

test('unknown route → 404', async () => {
  assert.equal((await call(newEnv(), 'GET', '/api/nope')).status, 404);
});

test('password change: customer, admin (env → stored), wrong current rejected', async () => {
  const env = newEnv();
  const token = await register(env);
  assert.equal((await call(env, 'PUT', '/api/me/password', { current: 'nope-nope', next: 'new-pass-22' }, token)).data.errors.current, 'wrong');
  assert.equal((await call(env, 'PUT', '/api/me/password', { current: PASS, next: 'short' }, token)).data.errors.next, 'too_short');
  const changed = await call(env, 'PUT', '/api/me/password', { current: PASS, next: 'new-pass-22' }, token);
  assert.equal(changed.status, 200);
  // шинэ token ажиллана (хуучин token-ий хүчингүй болох нь тусдаа тестэд)
  assert.equal((await call(env, 'GET', '/api/me', undefined, changed.data.token)).status, 200);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'bat@example.com', password: PASS })).status, 401);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'bat@example.com', password: 'new-pass-22' })).status, 200);

  const admin = await adminToken(env);
  assert.equal((await call(env, 'PUT', '/api/me/password', { current: 'admin-pass-1', next: 'admin-pass-2' }, admin)).status, 200);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'admin-pass-1' })).status, 401);
  const again = await call(env, 'POST', '/api/auth/login', { email: 'admin@monur.mn', password: 'admin-pass-2' });
  assert.equal(again.data.user.role, 'admin');
});

test('site info: public read, admin-only update with validation', async () => {
  const env = newEnv();
  assert.deepEqual((await call(env, 'GET', '/api/site')).data.site, { phone: '', email: '', address: '', facebook: '', instagram: '' });
  const customer = await register(env);
  const site = { phone: '+976 7700-1122', email: 'Hello@Monur.mn', address: 'УБ', facebook: 'https://facebook.com/monur', instagram: '' };
  assert.equal((await call(env, 'PUT', '/api/admin/site', site, customer)).status, 403);
  const admin = await adminToken(env);
  assert.deepEqual((await call(env, 'PUT', '/api/admin/site', { ...site, facebook: 'facebook.com', phone: 'x' }, admin)).data.errors, { phone: 'invalid', facebook: 'invalid' });
  assert.equal((await call(env, 'PUT', '/api/admin/site', site, admin)).status, 200);
  assert.equal((await call(env, 'GET', '/api/site')).data.site.email, 'hello@monur.mn');
});

test('feedback: anyone sends, only admin reads/deletes', async () => {
  const env = newEnv();
  assert.equal((await call(env, 'POST', '/api/feedback', { message: '   ' })).status, 400);
  assert.equal((await call(env, 'POST', '/api/feedback', { message: 'Нүүр хуудас удаан', page: '/' })).status, 201);
  const customer = await register(env);
  assert.equal((await call(env, 'POST', '/api/feedback', { message: 'Захиалга алдаа', page: '/product/x' }, customer)).status, 201);

  assert.equal((await call(env, 'GET', '/api/admin/feedback', undefined, customer)).status, 403);
  const admin = await adminToken(env);
  const list = (await call(env, 'GET', '/api/admin/feedback', undefined, admin)).data.feedback;
  assert.deepEqual(list.map((f: any) => [f.message, f.author]), [['Захиалга алдаа', 'Бат <bat@example.com>'], ['Нүүр хуудас удаан', '']]);

  assert.equal((await call(env, 'DELETE', `/api/admin/feedback/${list[0].id}`, undefined, admin)).status, 200);
  assert.equal((await call(env, 'DELETE', `/api/admin/feedback/${list[0].id}`, undefined, admin)).status, 404);
  assert.equal((await call(env, 'GET', '/api/admin/feedback', undefined, admin)).data.feedback.length, 1);
});

test('admin edits a product: fields change, kept/new/removed images resolve', async () => {
  const env = newEnv();
  const { admin, PRODUCT } = await setup(env);
  const PNG2 = PNG.replace('AAAAABJRU5ErkJggg==', 'AAAAABJRU5ErkJggg=');
  const p = (await call(env, 'POST', '/api/admin/products', PRODUCT, admin)).data.product;

  const edit = { ...PRODUCT, name: 'Буйдан 06', price: 1_500_000, highlights: ['Шинэ'], image: PNG2, photos: ['keep:2'], diagram: '' };
  const res = await call(env, 'PUT', `/api/admin/products/${p.id}`, edit, admin);
  assert.equal(res.status, 200);
  assert.deepEqual([res.data.product.name, res.data.product.price, res.data.product.photos, res.data.product.diagram, res.data.product.createdAt], ['Буйдан 06', 1_500_000, 1, false, p.createdAt]);
  assert.equal((await call(env, 'GET', `/api/products/${p.id}/image/2`)).status, 404);
  assert.equal((await call(env, 'GET', `/api/products/${p.id}/diagram`)).status, 404);
  const listed = (await call(env, 'GET', '/api/products')).data.products[0];
  assert.deepEqual([listed.name, listed.highlights], ['Буйдан 06', ['Шинэ']]);

  assert.equal((await call(env, 'PUT', `/api/admin/products/${p.id}`, { ...edit, image: 'keep:7' }, admin)).data.errors.photos, 'invalid');
  assert.equal((await call(env, 'PUT', '/api/admin/products/nope', edit, admin)).status, 404);
  assert.equal((await call(env, 'PUT', `/api/admin/products/${p.id}`, edit, await register(env))).status, 403);
});

test('old database (length/width/height + extras) upgrades in place to weight', async () => {
  const env = newEnv();
  const db = env.DB;
  await db.batch([
    db.prepare(`CREATE TABLE products (id TEXT PRIMARY KEY, category TEXT NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL, old_price INTEGER, summary TEXT NOT NULL, description TEXT NOT NULL,
      length REAL NOT NULL, width REAL NOT NULL, height REAL NOT NULL, lead_min INTEGER NOT NULL, lead_max INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE product_specs (product_id TEXT NOT NULL, kind TEXT NOT NULL, position INTEGER NOT NULL, label TEXT NOT NULL, value TEXT NOT NULL, unit TEXT NOT NULL DEFAULT '', PRIMARY KEY (product_id, kind, position))`),
    db.prepare("INSERT INTO products VALUES ('old', 'sofas', 'Хуучин', 100, NULL, 'a', 'b', 200, 90, 80, 3, 5, 'x', 'x')"),
    db.prepare("INSERT INTO product_specs VALUES ('old', 'extra', 0, 'Жин', '60', 'kg')"),
  ]);
  const list = (await call(env, 'GET', '/api/products')).data.products;
  assert.deepEqual(list.map((x: { id: string; weight?: number }) => [x.id, x.weight]), [['old', undefined]]);
  const admin = await adminToken(env);
  // хуучин барааны ангилал ('sofas') автоматаар үүснэ
  assert.deepEqual((await call(env, 'GET', '/api/catalog')).data.categories.map((c: any) => c.id), ['sofas']);
  assert.equal((await call(env, 'PUT', '/api/admin/products/old', { ...BASE, category: 'sofas', weight: 42 }, admin)).data.product.weight, 42);
});

test('customer order history: only own orders, newest first, status visible', async () => {
  const env = newEnv();
  const { sofa, bench } = await catalog(env);
  const a = await register(env);
  const b = await register(env, 'saraa@example.com', 'Сараа');
  const line = (id: string) => ({ lines: [{ id, qty: 2, color: 'oat' }] });
  await call(env, 'POST', '/api/orders', line(sofa.id), a);
  await call(env, 'POST', '/api/orders', line(bench.id), b);
  const second = (await call(env, 'POST', '/api/orders', line(bench.id), a)).data.order;
  await call(env, 'PUT', `/api/admin/orders/${second.id}`, { status: 'done' }, await adminToken(env));

  const mine = (await call(env, 'GET', '/api/me/orders', undefined, a)).data.orders;
  assert.deepEqual(mine.map((o: any) => [o.lines[0].name, o.status, o.total, o.lines[0].color]), [['Вандан 01', 'done', 800_000, 'oat'], ['Буйдан 05', 'new', 3_900_000, 'oat']]);
  assert.equal((await call(env, 'GET', '/api/me/orders')).status, 401);
});

test('password reset: link works once, sets new password, signs in', async () => {
  const env = newEnv();
  await register(env);
  const unknown = await call(env, 'POST', '/api/auth/forgot', { email: 'nobody@example.com' });
  assert.deepEqual(unknown.data, { ok: true });
  assert.equal((await call(env, 'POST', '/api/auth/forgot', { email: 'bad' })).status, 400);

  const sent = await call(env, 'POST', '/api/auth/forgot', { email: 'Bat@Example.com' });
  const token = new URL(sent.data.devLink, 'http://x').searchParams.get('token');
  assert.ok(token);
  assert.equal((await call(env, 'POST', '/api/auth/reset', { token, password: 'short' })).data.errors.password, 'too_short');
  const ok = await call(env, 'POST', '/api/auth/reset', { token, password: 'reset-pass-9' });
  assert.equal(ok.data.user.email, 'bat@example.com');
  assert.ok(ok.data.token);
  assert.equal((await call(env, 'POST', '/api/auth/reset', { token, password: 'reset-pass-9' })).status, 400);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'bat@example.com', password: 'reset-pass-9' })).status, 200);
  assert.equal((await call(env, 'POST', '/api/auth/login', { email: 'bat@example.com', password: PASS })).status, 401);

  // devLink зөвхөн DEV_MAIL_LINKS үед
  const prod = { ...newEnv(), DEV_MAIL_LINKS: undefined };
  assert.equal((await registerRaw(prod)).data.devLink, undefined);
  assert.deepEqual((await call(prod, 'POST', '/api/auth/forgot', { email: 'bat@example.com' })).data, { ok: true });
});

test('categories: admin adds, renames, reorders; cannot delete one that has products', async () => {
  const env = newEnv();
  const admin = await adminToken(env);
  const customer = await register(env);
  assert.deepEqual((await call(env, 'GET', '/api/catalog')).data, { categories: [], products: [] });
  assert.equal((await call(env, 'POST', '/api/admin/categories', { name: 'Ор' }, customer)).status, 403);
  assert.equal((await call(env, 'POST', '/api/admin/categories', { name: '  ' }, admin)).data.errors.name, 'required');
  const bed = await makeCategory(env, admin, 'Ор');
  const chair = await makeCategory(env, admin, 'Сандал');
  assert.equal((await call(env, 'POST', '/api/admin/categories', { name: 'ор' }, admin)).status, 409);

  assert.equal((await call(env, 'PUT', `/api/admin/categories/${chair}`, { name: 'Сандал, вандан' }, admin)).data.category.name, 'Сандал, вандан');
  assert.equal((await call(env, 'PUT', '/api/admin/categories', { ids: [chair] }, admin)).status, 400);
  const ordered = (await call(env, 'PUT', '/api/admin/categories', { ids: [chair, bed] }, admin)).data.categories;
  assert.deepEqual(ordered.map((c: any) => c.id), [chair, bed]);

  await call(env, 'POST', '/api/admin/products', { ...BASE, category: bed }, admin);
  assert.equal((await call(env, 'DELETE', `/api/admin/categories/${bed}`, undefined, admin)).data.error, 'not_empty');
  assert.equal((await call(env, 'DELETE', `/api/admin/categories/${chair}`, undefined, admin)).status, 200);
  const cat = (await call(env, 'GET', '/api/catalog')).data;
  assert.deepEqual([cat.categories.map((c: any) => c.name), cat.products.length], [['Ор'], 1]);
});

test('reviews: only verified customers who ordered; one per product (editable); admin removes; rating summary', async () => {
  const env = newEnv();
  const { admin, sofa } = await catalog(env);
  const path = `/api/products/${sofa.id}/reviews`;
  assert.deepEqual((await call(env, 'GET', path)).data, { rating: { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] }, reviews: [], access: 'login' });
  assert.equal((await call(env, 'GET', '/api/products/nope/reviews')).status, 404);

  const bat = await register(env);
  assert.equal((await call(env, 'GET', path, undefined, bat)).data.access, 'order');
  assert.equal((await call(env, 'PUT', path, { rating: 5, text: 'Гоё' }, bat)).status, 403);
  assert.equal((await call(env, 'GET', path, undefined, (await registerRaw(env, 'new@example.com')).data.token)).data.access, 'verify');
  assert.equal((await call(env, 'GET', path, undefined, admin)).data.access, 'admin');

  await call(env, 'POST', '/api/orders', { lines: [{ id: sofa.id, qty: 1 }] }, bat);
  assert.deepEqual((await call(env, 'PUT', path, { rating: 6, text: '', image: 'bad' }, bat)).data.errors, { rating: 'invalid', text: 'required', image: 'invalid' });
  const first = await call(env, 'PUT', path, { rating: 4, text: 'Гоё', image: PNG }, bat);
  assert.equal(first.status, 200);
  assert.deepEqual([first.data.rating.count, first.data.reviews[0].image, first.data.reviews[0].mine, first.data.access], [1, true, true, 'ok']);
  const id = first.data.reviews[0].id;
  assert.equal((await call(env, 'GET', `/api/reviews/${id}/image`)).status, 200);

  // засвар: ижил мөр, зураг хэвээр
  const edited = await call(env, 'PUT', path, { rating: 2, text: 'Дунд', image: 'keep' }, bat);
  assert.deepEqual([edited.data.reviews.length, edited.data.reviews[0].id, edited.data.reviews[0].image, edited.data.rating.distribution], [1, id, true, [0, 0, 0, 1, 0]]);

  const saraa = await register(env, 'saraa@example.com', 'Сараа');
  await call(env, 'POST', '/api/orders', { lines: [{ id: sofa.id, qty: 1 }] }, saraa);
  await new Promise((r) => setTimeout(r, 5));
  await call(env, 'PUT', path, { rating: 5, text: 'Маш сайн' }, saraa);
  const pub = (await call(env, 'GET', path)).data;
  assert.deepEqual([pub.rating.average, pub.rating.count, pub.reviews.map((r: any) => r.name), pub.reviews.some((r: any) => r.mine)], [3.5, 2, ['Сараа', 'Бат'], false]);
  assert.deepEqual((await call(env, 'GET', '/api/catalog')).data.products.find((p: any) => p.id === sofa.id).rating, { average: 3.5, count: 2 });

  assert.equal((await call(env, 'DELETE', path, undefined, saraa)).data.rating.count, 1);
  assert.equal((await call(env, 'DELETE', `/api/admin/reviews/${id}`, undefined, bat)).status, 403);
  assert.equal((await call(env, 'DELETE', `/api/admin/reviews/${id}`, undefined, admin)).status, 200);
  assert.equal((await call(env, 'GET', path)).data.rating.count, 0);
});

test('rate limiting: repeated failed logins are blocked with 429', async () => {
  const env = newEnv();
  await register(env);
  const tries: number[] = [];
  for (let i = 0; i < 11; i++) tries.push((await call(env, 'POST', '/api/auth/login', { email: 'bat@example.com', password: 'wrong-pass-1' })).status);
  assert.deepEqual([tries[0], tries[9], tries[10]], [401, 401, 429]);
  // өөр IP-д нөлөөлөхгүй
  const other = await handle(new Request('http://api.test/api/auth/login', {
    method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.2' }, body: JSON.stringify({ email: 'bat@example.com', password: PASS }),
  }), env);
  assert.equal(other.status, 200);
});

test('production safety: no AUTH_SECRET → refuses; oversized body ignored; sitemap lists products', async () => {
  const env = newEnv();
  assert.equal((await call({ ...env, AUTH_SECRET: undefined, DEV_MAIL_LINKS: undefined }, 'GET', '/api/catalog')).data.error, 'misconfigured');
  assert.equal((await call(env, 'POST', '/api/feedback', { message: 'x'.repeat(2_100_000) })).status, 400);
  const { sofa } = await catalog(env);
  const res = await handle(new Request('https://monur.mn/sitemap.xml'), { ...env, APP_URL: 'https://monur.mn' });
  const xml = await res.text();
  assert.ok(xml.includes(`<loc>https://monur.mn/product/${sofa.id}</loc>`));
  assert.ok(xml.includes('<loc>https://monur.mn/terms</loc>'));
});

test('bilingual: manual English kept aligned; empty English auto-filled by AI; no AI → plain Mongolian fallback', async () => {
  const env = newEnv();
  const { admin, PRODUCT } = await setup(env);
  const en = { name: 'Sofa 05', highlights: ['Removable cover', 'x'], materials: [{ label: 'Frame', value: '' }], colors: ['Oat'] };
  const made = (await call(env, 'POST', '/api/admin/products', { ...PRODUCT, en }, admin)).data.product;
  // '' гэсэн монгол мөрийг орхисон тул англи мөр индексээр таарна
  assert.deepEqual(made.en.highlights, ['Removable cover']);
  assert.equal(made.en.name, 'Sofa 05');
  assert.equal(made.en.summary, '');
  assert.deepEqual(made.en.colors, ['Oat', '']);
  assert.equal((await call(env, 'POST', '/api/admin/translate', { texts: ['сайн'] }, admin)).status, 503);

  const ai = { run: async (_m: string, input: Record<string, unknown>) => ({ translated_text: `EN(${input.text})` }) };
  const aiEnv = { ...env, AI: ai } as Env;
  assert.deepEqual((await call(aiEnv, 'POST', '/api/admin/translate', { texts: ['сайн', ''] }, admin)).data.texts, ['EN(сайн)', '']);
  assert.equal((await call(aiEnv, 'POST', '/api/admin/translate', { texts: new Array(41).fill('a') }, admin)).status, 400);
  const auto = (await call(aiEnv, 'POST', '/api/admin/products', PRODUCT, admin)).data.product;
  assert.equal(auto.en.name, 'EN(Буйдан 05)');
  assert.equal(auto.en.materials[0].label, 'EN(Хүрээ)');
  const cat = (await call(aiEnv, 'POST', '/api/admin/categories', { name: 'Сандал' }, admin)).data.category;
  assert.equal(cat.nameEn, 'EN(Сандал)');
  assert.equal((await call(aiEnv, 'POST', '/api/admin/categories', { name: 'Ширээ', nameEn: 'Tables' }, admin)).data.category.nameEn, 'Tables');
  // дутуу англи хувилбарыг нөхнө (одоо байгаа гараар бичсэнийг хэвээр үлдээнэ)
  const fix = (await call(aiEnv, 'POST', '/api/admin/translate-missing', {}, admin)).data;
  assert.equal(fix.left, 0);
  const all = (await call(env, 'GET', '/api/catalog')).data.products as any[];
  const first = all.find((p) => p.id === made.id);
  assert.equal(first.en.name, 'Sofa 05');
  assert.equal(first.en.summary, 'EN(Зөөлөн буйдан)');
});
