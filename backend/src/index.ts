import { hashPassword, randomToken, safeEqual, sha256, signToken, verifyPassword, verifyToken } from './auth.ts';
import { ensureSchema } from './db.ts';
import { fillProductEn, translate, TRANSLATE_LIMIT } from './translate.ts';
import { googleProfile } from './google.ts';
import { json, preflight, readJson } from './http.ts';
import { sendOrderMail, sendResetMail, sendVerifyMail } from './mail.ts';
import { Repo, type Img } from './repo.ts';
import type { Env, Order, OrderLine, Product, User } from './types.ts';
import {
  parseCategoryName, parseFeedback, parseLogin, parseOrderLines, parsePassword, parseProduct, parseProfile, parseRegister, parseReview, parseSite, parseStatus,
} from './validate.ts';

const HOUR = 60 * 60;
const RESET_TTL_MS = HOUR * 1000;
const VERIFY_TTL_MS = 24 * HOUR * 1000;
const PRODUCT_BODY_MAX = 16_000_000; // 9 зураг + хэмжээний зураг

/** Cloudflare-ийн ctx (и-мэйлийг хариуны дараа илгээхэд). Тестэд байхгүй байж болно */
type Ctx = { waitUntil(p: Promise<unknown>): void };

/** И-мэйл баталгаажуулалт шаардах эсэх: REQUIRE_VERIFY="0" бол үгүй */
const verifyRequired = (env: Env) => env.REQUIRE_VERIFY !== '0';

const isAdminEmail = (env: Env, email: string) => !!env.ADMIN_EMAIL && !!env.ADMIN_PASSWORD && env.ADMIN_EMAIL.trim().toLowerCase() === email;

/** Token хүчинтэй, нууц үг солигдохоос өмнө олгогдоогүй бол хэрэглэгч */
async function authenticate(request: Request, env: Env, repo: Repo): Promise<User | null> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const claim = token ? await verifyToken(token, env.AUTH_SECRET) : null;
  const found = claim ? await repo.session(claim.sub) : null;
  const user = found && claim!.iat >= found.tokensAfter ? found.user : null;
  // Баталгаажуулалт унтраалттай үед өмнө бүртгүүлсэн хэрэглэгч автоматаар баталгаажна
  if (user && !user.verified && !verifyRequired(env)) { await repo.markVerified(user.id); return { ...user, verified: true }; }
  return user;
}

const session = async (env: Env, user: User) => json(env, { token: await signToken(user.id, env.AUTH_SECRET), user });

/** "data:image/png;base64,...." → { mime, data } */
function fromDataUrl(v: string): Img | null {
  const m = v.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  return m ? { mime: m[1], data: m[2] } : null;
}

/** Шинэ (data URL) эсвэл хуучин ('keep:N' / 'keep') зургийг бодит зураг болгоно */
const resolveImage = (v: string, old: Map<string, Img>): Img | null => (v.startsWith('keep') ? old.get(v) ?? null : fromDataUrl(v));

function imageResponse(env: Env, img: Img): Response {
  const bytes = Uint8Array.from(atob(img.data), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      'content-type': img.mime, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff',
      'access-control-allow-origin': env.ALLOWED_ORIGIN || '*', 'cross-origin-resource-policy': 'cross-origin',
    },
  });
}

/** Сайтын хаяг (и-мэйлийн холбоос, sitemap) */
const appUrl = (env: Env, request: Request) => (env.APP_URL || request.headers.get('origin') || new URL(request.url).origin).replace(/\/$/, '');
const devLinks = (env: Env) => env.DEV_MAIL_LINKS === '1';

/** Үнэлгээ бичих эрх: ok | login (нэвтрээгүй) | verify (и-мэйл баталгаажаагүй) | order (захиалаагүй) | admin */
type ReviewAccess = 'ok' | 'login' | 'verify' | 'order' | 'admin';
async function reviewAccess(repo: Repo, me: User | null, productId: string): Promise<ReviewAccess> {
  if (!me) return 'login';
  if (me.role === 'admin') return 'admin';
  if (!me.verified) return 'verify';
  return (await repo.hasOrdered(me.id, productId)) ? 'ok' : 'order';
}

async function reviewsPayload(repo: Repo, me: User | null, productId: string) {
  const list = await repo.reviews(productId);
  const distribution = [0, 0, 0, 0, 0];
  for (const r of list) distribution[5 - r.rating] += 1;
  const count = list.length;
  const average = count ? Math.round((list.reduce((a, r) => a + r.rating, 0) / count) * 10) / 10 : 0;
  return {
    rating: { average, count, distribution },
    reviews: list.map(({ userId, ...r }) => ({ ...r, mine: !!me && userId === me.id })),
    access: await reviewAccess(repo, me, productId),
  };
}

/**
 * Бүх API энд. Өгөгдөл: D1 (src/repo.ts, migrations/0001_init.sql). Маршрут:
 *   GET  /api/health
 *   POST /api/auth/register { name, email, password, phone, address, accept } → { token, user, devLink? } (баталгаажуулах и-мэйл)
 *   POST /api/auth/google   { accessToken, accept? }   → { token, user }   (шинэ хэрэглэгчид accept заавал)
 *   POST /api/auth/login    { email, password }        → { token, user }
 *   POST /api/auth/forgot   { email }                  → { ok }            (сэргээх холбоос и-мэйлээр)
 *   POST /api/auth/reset    { token, password }        → { token, user }
 *   POST /api/auth/verify   { token }                  → { token, user }   (и-мэйл баталгаажуулах холбоос)
 *   GET  /api/catalog                          → { categories, products }
 *   GET  /api/products/:id/image[/:n] | /diagram → зураг
 *   GET|PUT|DELETE /api/products/:id/reviews   → { rating, reviews, access }  (бичих: захиалсан, баталгаажсан хэрэглэгч)
 *   GET  /api/reviews/:id/image
 *   GET  /api/site, GET /sitemap.xml
 *   POST /api/feedback     { message, page }
 *   POST /api/orders       { lines: [{ id, qty, color }] } → { order }  (нэвтэрсэн, баталгаажсан; админд и-мэйл)
 *   GET  /api/me/orders, GET|PUT /api/me, PUT /api/me/password { current, next }, POST /api/me/verify (дахин илгээх)
 *   Админ: POST /api/admin/products, PUT|DELETE /api/admin/products/:id,
 *          POST /api/admin/categories { name }, PUT /api/admin/categories { ids } (дараалал), PUT|DELETE /api/admin/categories/:id,
 *          GET /api/admin/orders, PUT /api/admin/orders/:id { status }, DELETE /api/admin/reviews/:id,
 *          GET /api/admin/feedback, DELETE /api/admin/feedback/:id, PUT /api/admin/site
 * Нэвтрэх, бүртгэл, сэргээх, санал, захиалга, үнэлгээнд давтамжийн хязгаартай (429 too_many).
 */
export async function handle(request: Request, env: Env, ctx?: Ctx): Promise<Response> {
  if (request.method === 'OPTIONS') return preflight(env);

  const url = new URL(request.url);
  const { pathname } = url;
  const route = `${request.method} ${pathname}`;
  if (route === 'GET /api/health') return json(env, { ok: true });

  // Сайтын файлууд (frontend/dist) нэг Worker-ээр үйлчилнэ: API биш хүсэлтийг шууд тэдгээр рүү
  if (!pathname.startsWith('/api/') && pathname !== '/sitemap.xml' && env.ASSETS) return env.ASSETS.fetch(request);

  // Үйлдвэрлэлд token-ий нууц түлхүүргүйгээр ажиллахгүй (хөгжүүлэлтэд DEV_MAIL_LINKS=1 үед түр түлхүүр)
  if (!env.AUTH_SECRET && !devLinks(env)) return json(env, { error: 'misconfigured' }, 500);
  if (!env.DB) return json(env, { error: 'db_unavailable' }, 500);
  await ensureSchema(env.DB);
  const repo = new Repo(env.DB);

  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  /** Хязгаараас хэтэрвэл true (давтамж: limit удаа / windowSec) */
  const limited = async (key: string, limit: number, windowSec: number) => !(await repo.allow(key, limit, windowSec));
  const tooMany = () => json(env, { error: 'too_many' }, 429, { 'retry-after': '600' });
  const later = (p: Promise<unknown>) => { if (ctx) ctx.waitUntil(p); else return p; };

  /** Баталгаажуулах холбоос үүсгэж илгээнэ. И-мэйл тохируулаагүй хөгжүүлэлтэд холбоосыг буцаана */
  const sendVerification = async (user: User): Promise<string | undefined> => {
    const token = randomToken();
    await repo.createLink('email_verifications', await sha256(token), user.id, new Date(Date.now() + VERIFY_TTL_MS).toISOString());
    const link = `${appUrl(env, request)}/verify?token=${token}`;
    const sent = await sendVerifyMail(env, user.email, link);
    return !sent && devLinks(env) ? link : undefined;
  };

  /* ---------- Нэвтрэлт ---------- */

  if (route === 'POST /api/auth/register') {
    if (await limited(`register:${ip}`, 10, HOUR)) return tooMany();
    const parsed = parseRegister(await readJson(request));
    if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
    const { name, email, password, phone, address } = parsed.value;
    if (isAdminEmail(env, email) || (await repo.userByEmail(email))) return json(env, { errors: { email: 'taken' } }, 409);

    const now = new Date().toISOString();
    const user: User = { id: crypto.randomUUID(), role: 'customer', name, email, phone, address, verified: !verifyRequired(env), createdAt: now, updatedAt: now };
    await repo.saveUser(user, true);
    await repo.setCredential(user.id, await hashPassword(password));
    const devLink = verifyRequired(env) ? await sendVerification(user) : undefined;
    return json(env, { token: await signToken(user.id, env.AUTH_SECRET), user, ...(devLink ? { devLink } : {}) }, 201);
  }

  if (route === 'POST /api/auth/google') {
    if (!env.GOOGLE_CLIENT_ID) return json(env, { error: 'google_unavailable' }, 503);
    if (await limited(`google:${ip}`, 20, 15 * 60)) return tooMany();
    const body = (await readJson(request)) as { accessToken?: unknown; accept?: unknown } | null;
    const token = body?.accessToken;
    const profile = typeof token === 'string' && token ? await googleProfile(token, env.GOOGLE_CLIENT_ID) : null;
    // Админ зөвхөн нууц үгээр орно
    if (!profile || isAdminEmail(env, profile.email)) return json(env, { error: 'invalid_credentials' }, 401);

    let user = await repo.userByEmail(profile.email);
    if (!user) {
      // Шинэ бүртгэл: үйлчилгээний нөхцөлийг заавал зөвшөөрнө
      if (body?.accept !== true) return json(env, { error: 'terms_required' }, 400);
      const now = new Date().toISOString();
      user = { id: crypto.randomUUID(), role: 'customer', name: profile.name, email: profile.email, phone: '', address: '', verified: true, createdAt: now, updatedAt: now };
      await repo.saveUser(user, true);
    } else if (!user.verified) {
      // Google и-мэйлийг баталгаажуулсан
      await repo.markVerified(user.id);
      user = { ...user, verified: true };
    }
    return session(env, user);
  }

  if (route === 'POST /api/auth/login') {
    const parsed = parseLogin(await readJson(request));
    if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
    const { email, password } = parsed.value;
    if ((await limited(`login:${ip}:${email}`, 10, 15 * 60)) || (await limited(`login:${ip}`, 50, 15 * 60))) return tooMany();
    const invalid = () => json(env, { error: 'invalid_credentials' }, 401);

    let user = await repo.userByEmail(email);
    if (isAdminEmail(env, email)) {
      // Админ: сольсон бол хадгалсан нууц үг, эс бөгөөс Env-ийнх. Бүртгэл анх нэвтрэхэд үүснэ
      const cred = user?.role === 'admin' ? await repo.credential(user.id) : null;
      const ok = cred ? await verifyPassword(password, cred) : await safeEqual(password, env.ADMIN_PASSWORD ?? '');
      if (!ok) return invalid();
      if (user?.role !== 'admin') {
        const now = new Date().toISOString();
        user = { id: user?.id ?? crypto.randomUUID(), name: user?.name ?? 'Админ', phone: user?.phone ?? '', address: user?.address ?? '', email, role: 'admin', verified: true, createdAt: user?.createdAt ?? now, updatedAt: now };
        await repo.saveUser(user);
      }
    } else {
      const cred = user && (await repo.credential(user.id));
      // Бүртгэлгүй имэйлд ч хэш тооцож, хариуны хугацаагаар имэйл байгаа эсэхийг илтгэхгүй
      const ok = cred ? await verifyPassword(password, cred) : (await hashPassword(password), false);
      if (!user || !ok) return invalid();
    }
    if (!user.verified && !verifyRequired(env)) { await repo.markVerified(user.id); user = { ...user, verified: true }; }
    return session(env, user);
  }

  if (route === 'POST /api/auth/forgot') {
    const raw = (await readJson(request)) as { email?: unknown } | null;
    const email = typeof raw?.email === 'string' ? raw.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) return json(env, { errors: { email: email ? 'invalid' : 'required' } }, 400);
    if ((await limited(`forgot:${email}`, 3, HOUR)) || (await limited(`forgot:${ip}`, 10, HOUR))) return tooMany();

    // Бүртгэлтэй эсэхээс үл хамааран ижил хариу (и-мэйл байгаа эсэхийг илтгэхгүй)
    const user = await repo.userByEmail(email);
    let devLink: string | undefined;
    if (user) {
      const token = randomToken();
      await repo.createLink('password_resets', await sha256(token), user.id, new Date(Date.now() + RESET_TTL_MS).toISOString());
      const link = `${appUrl(env, request)}/reset?token=${token}`;
      const sent = await sendResetMail(env, email, link);
      if (!sent && devLinks(env)) devLink = link;
    }
    return json(env, { ok: true, ...(devLink ? { devLink } : {}) });
  }

  if (route === 'POST /api/auth/reset') {
    if (await limited(`reset:${ip}`, 10, HOUR)) return tooMany();
    const raw = (await readJson(request)) as { token?: unknown; password?: unknown } | null;
    const token = typeof raw?.token === 'string' ? raw.token : '';
    const password = typeof raw?.password === 'string' ? raw.password : '';
    if (password.length < 8) return json(env, { errors: { password: password ? 'too_short' : 'required' } }, 400);
    if (password.length > 100) return json(env, { errors: { password: 'too_long' } }, 400);
    const userId = token ? await repo.takeLink('password_resets', await sha256(token)) : null;
    const user = userId ? await repo.userById(userId) : null;
    if (!user) return json(env, { error: 'invalid_token' }, 400);
    await repo.setCredential(user.id, await hashPassword(password));
    // Холбоос и-мэйлээр ирсэн тул и-мэйл баталгаажсан
    await repo.markVerified(user.id);
    return session(env, { ...user, verified: true });
  }

  if (route === 'POST /api/auth/verify') {
    if (await limited(`verify:${ip}`, 20, HOUR)) return tooMany();
    const raw = (await readJson(request)) as { token?: unknown } | null;
    const token = typeof raw?.token === 'string' ? raw.token : '';
    const userId = token ? await repo.takeLink('email_verifications', await sha256(token)) : null;
    const user = userId ? await repo.userById(userId) : null;
    if (!user) return json(env, { error: 'invalid_token' }, 400);
    await repo.markVerified(user.id);
    return session(env, { ...user, verified: true });
  }

  /* ---------- Нийтэд ---------- */

  if (route === 'GET /api/catalog') {
    const [categories, products] = await Promise.all([repo.categories(), repo.products()]);
    return json(env, { categories, products });
  }
  if (route === 'GET /api/products') return json(env, { products: await repo.products() });
  if (route === 'GET /api/site') return json(env, { site: await repo.site() });

  if (route === 'GET /sitemap.xml') {
    const base = appUrl(env, request);
    const products = await repo.products();
    const urls = ['/', '/terms', ...products.map((p) => `/product/${encodeURIComponent(p.id)}`)];
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
    return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  }

  // Зураг: үндсэн (/image), нэмэлт (/image/1 ...), хэмжээний зураг (/diagram)
  const picture = pathname.match(/^\/api\/products\/([^/]+)\/(image(?:\/(\d+))?|diagram)$/);
  if (picture && request.method === 'GET') {
    const id = decodeURIComponent(picture[1]);
    const img = picture[2] === 'diagram' ? await repo.image(id, 'diagram', 0) : await repo.image(id, 'photo', Number(picture[3] ?? 0));
    return img ? imageResponse(env, img) : json(env, { error: 'not_found' }, 404);
  }

  const reviewImage = pathname.match(/^\/api\/reviews\/([^/]+)\/image$/);
  if (reviewImage && request.method === 'GET') {
    const img = await repo.reviewImage(decodeURIComponent(reviewImage[1]));
    return img ? imageResponse(env, img) : json(env, { error: 'not_found' }, 404);
  }

  // Үнэлгээ: унших (хэн ч), бичих/засах, өөрийнхийгөө устгах
  const reviewsOf = pathname.match(/^\/api\/products\/([^/]+)\/reviews$/);
  if (reviewsOf) {
    const productId = decodeURIComponent(reviewsOf[1]);
    if (!(await repo.product(productId))) return json(env, { error: 'not_found' }, 404);
    const me = await authenticate(request, env, repo);

    if (request.method === 'GET') return json(env, await reviewsPayload(repo, me, productId));

    if (request.method === 'PUT') {
      const access = await reviewAccess(repo, me, productId);
      if (access !== 'ok') return json(env, { error: access }, access === 'login' ? 401 : 403);
      if (await limited(`review:${me!.id}`, 10, HOUR)) return tooMany();
      const parsed = parseReview(await readJson(request));
      if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
      const { rating, text, image } = parsed.value;
      const old = await repo.ownReview(productId, me!.id);
      const now = new Date().toISOString();
      const picture = image === 'keep' ? old?.image ?? null : image ? fromDataUrl(image) : null;
      await repo.saveReview(
        { id: old?.id ?? crypto.randomUUID(), productId, name: me!.name, rating, text, image: !!picture, createdAt: old?.createdAt ?? now, updatedAt: now },
        me!.id, picture,
      );
      return json(env, await reviewsPayload(repo, me, productId));
    }

    if (request.method === 'DELETE') {
      if (!me) return json(env, { error: 'unauthorized' }, 401);
      const old = await repo.ownReview(productId, me.id);
      if (!old) return json(env, { error: 'not_found' }, 404);
      await repo.deleteReview(old.id, me.id);
      return json(env, await reviewsPayload(repo, me, productId));
    }
  }

  if (route === 'POST /api/feedback') {
    if (await limited(`feedback:${ip}`, 5, 10 * 60)) return tooMany();
    const body = parseFeedback(await readJson(request));
    if (!body) return json(env, { error: 'invalid_feedback' }, 400);
    const me = await authenticate(request, env, repo);
    await repo.addFeedback({ id: crypto.randomUUID(), ...body, author: me ? `${me.name} <${me.email}>` : '', createdAt: new Date().toISOString() }, me?.id ?? null);
    return json(env, { ok: true }, 201);
  }

  /* ---------- Нэвтэрсэн хэрэглэгч ---------- */

  if (route === 'POST /api/orders') {
    const me = await authenticate(request, env, repo);
    if (!me) return json(env, { error: 'unauthorized' }, 401);
    if (!me.verified) return json(env, { error: 'unverified' }, 403);
    if (await limited(`order:${me.id}`, 10, HOUR)) return tooMany();
    const items = parseOrderLines(await readJson(request));
    if (!items) return json(env, { error: 'invalid_order' }, 400);

    // Нэр, үнийг өгөгдлийн сангаас (захиалах үеийн хуулбар). Байхгүй бараа, өнгө орсон бол татгалзана
    const catalog = new Map((await repo.products()).map((p) => [p.id, p]));
    const lines: OrderLine[] = [];
    for (const item of items) {
      const p = catalog.get(item.id);
      if (!p || (item.color && !p.colors.some((c) => c.id === item.color))) return json(env, { error: 'invalid_order' }, 400);
      lines.push({ id: p.id, name: p.name, price: p.price, qty: item.qty, ...(item.color ? { color: item.color } : {}) });
    }

    const { name, email, phone, address } = me;
    const order: Order = {
      id: crypto.randomUUID(), userId: me.id, customer: { name, email, phone, address }, lines,
      total: lines.reduce((sum, l) => sum + l.price * l.qty, 0), status: 'new', createdAt: new Date().toISOString(),
    };
    await repo.saveOrder(order);
    // Админд мэдэгдэл (өнгийг нэрээр). Илгээж чадаагүй ч захиалга хадгалагдсан
    const named = { ...order, lines: lines.map((l) => ({ ...l, color: l.color && catalog.get(l.id)!.colors.find((c) => c.id === l.color)?.name })) };
    await later(sendOrderMail(env, named, `${appUrl(env, request)}/admin`).catch(() => false));
    return json(env, { order }, 201);
  }

  if (route === 'GET /api/me/orders') {
    const me = await authenticate(request, env, repo);
    if (!me) return json(env, { error: 'unauthorized' }, 401);
    return json(env, { orders: await repo.orders({ userId: me.id }) });
  }

  if (route === 'POST /api/me/verify') {
    const me = await authenticate(request, env, repo);
    if (!me) return json(env, { error: 'unauthorized' }, 401);
    if (me.verified) return json(env, { ok: true, verified: true });
    if (await limited(`resend:${me.id}`, 3, HOUR)) return tooMany();
    const devLink = await sendVerification(me);
    return json(env, { ok: true, ...(devLink ? { devLink } : {}) });
  }

  if (route === 'PUT /api/me/password') {
    const me = await authenticate(request, env, repo);
    if (!me) return json(env, { error: 'unauthorized' }, 401);
    if (await limited(`password:${me.id}`, 10, HOUR)) return tooMany();
    const parsed = parsePassword(await readJson(request));
    if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
    const { current, next } = parsed.value;

    const cred = await repo.credential(me.id);
    const admin = me.role === 'admin' && isAdminEmail(env, me.email);
    // Админ анх Env-ийн нууц үгтэй; Google-ээр бүртгүүлсэн хэрэглэгч нууц үггүй тул шууд шинэ нууц үг тавина
    const ok = cred ? await verifyPassword(current, cred) : admin ? await safeEqual(current, env.ADMIN_PASSWORD ?? '') : true;
    if (!ok) return json(env, { errors: { current: current ? 'wrong' : 'required' } }, 400);

    // Бусад төхөөрөмж дээрх нэвтрэлт хүчингүй болно; энэ төхөөрөмжид шинэ token
    await repo.setCredential(me.id, await hashPassword(next));
    return session(env, me);
  }

  if (pathname === '/api/me') {
    const me = await authenticate(request, env, repo);
    if (!me) return json(env, { error: 'unauthorized' }, 401);
    if (request.method === 'GET') return json(env, { user: me });
    if (request.method === 'PUT') {
      const parsed = parseProfile(await readJson(request));
      if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
      // имэйл нь нэвтрэх таних тэмдэг тул энд солигдохгүй
      const user: User = { ...me, ...parsed.value, email: me.email, updatedAt: new Date().toISOString() };
      await repo.saveUser(user);
      return json(env, { user });
    }
  }

  /* ---------- Админ ---------- */

  if (pathname.startsWith('/api/admin/')) {
    const me = await authenticate(request, env, repo);
    if (!me) return json(env, { error: 'unauthorized' }, 401);
    // Админ эрх нь ADMIN_EMAIL-тэй хамт хүчинтэй (env-ээс хасвал хуучин token ч эрхээ алдана)
    if (me.role !== 'admin' || !isAdminEmail(env, me.email)) return json(env, { error: 'forbidden' }, 403);

    if (route === 'GET /api/admin/orders') return json(env, { orders: await repo.orders() });
    if (route === 'GET /api/admin/feedback') return json(env, { feedback: await repo.feedback() });

    if (route === 'PUT /api/admin/site') {
      const parsed = parseSite(await readJson(request));
      if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
      await repo.saveSite(parsed.value);
      return json(env, { site: parsed.value });
    }

    /* Орчуулга (монгол → англи). AI холбоогүй бол 503 — админ англи хувилбарыг гараар бөглөнө */
    if (route === 'POST /api/admin/translate') {
      const texts = ((await readJson(request)) as { texts?: unknown } | null)?.texts;
      if (!Array.isArray(texts) || texts.length > TRANSLATE_LIMIT || texts.some((t) => typeof t !== 'string' || t.length > 1000)) return json(env, { error: 'invalid' }, 400);
      const out = await translate(env, texts as string[]);
      return out ? json(env, { texts: out }) : json(env, { error: 'translate_unavailable' }, 503);
    }
    /* Англи нь дутуу бараа, ангиллыг бөглөнө (нэг дуудлагад хязгаартай; left > 0 бол дахин дуудна) */
    if (route === 'POST /api/admin/translate-missing') {
      if (!env.AI) return json(env, { error: 'translate_unavailable' }, 503);
      let budget = TRANSLATE_LIMIT;
      for (const c of await repo.categories()) {
        if (c.nameEn || budget <= 0) continue;
        const out = await translate(env, [c.name]);
        budget -= 1;
        if (out?.[0]) await repo.setCategoryEn(c.id, out[0].slice(0, 40));
      }
      let left = 0;
      for (const p of await repo.products()) {
        const r = await fillProductEn(env, p, Math.max(budget, 0));
        budget -= r.done;
        left += r.left;
        if (r.done) await repo.setProductEn(p.id, r.product.en!);
      }
      return json(env, { left, done: TRANSLATE_LIMIT - budget });
    }

    /* Ангилал */
    if (route === 'POST /api/admin/categories') {
      const parsed = parseCategoryName(await readJson(request));
      if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
      const all = await repo.categories();
      if (all.some((c) => c.name.toLowerCase() === parsed.value.toLowerCase())) return json(env, { errors: { name: 'taken' } }, 409);
      const nameEn = parsed.en || ((await translate(env, [parsed.value]))?.[0] ?? '').slice(0, 40);
      return json(env, { category: await repo.addCategory(`k-${crypto.randomUUID().slice(0, 8)}`, parsed.value, nameEn) }, 201);
    }
    if (route === 'PUT /api/admin/categories') {
      const ids = ((await readJson(request)) as { ids?: unknown } | null)?.ids;
      const all = (await repo.categories()).map((c) => c.id);
      const valid = Array.isArray(ids) && ids.length === all.length && new Set(ids).size === ids.length && ids.every((id) => typeof id === 'string' && all.includes(id));
      if (!valid) return json(env, { error: 'invalid_order' }, 400);
      await repo.orderCategories(ids as string[]);
      return json(env, { categories: await repo.categories() });
    }

    if (route === 'POST /api/admin/products') {
      const parsed = parseProduct(await readJson(request, PRODUCT_BODY_MAX));
      if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
      if (!(await repo.category(parsed.value.category))) return json(env, { errors: { category: 'invalid' } }, 400);
      const { image, photos, diagram, ...fields } = parsed.value;
      const now = new Date().toISOString();
      const product: Product = {
        id: `c-${crypto.randomUUID().slice(0, 8)}`, ...fields, photos: photos.length, diagram: !!diagram, rating: { average: 0, count: 0 }, createdAt: now, updatedAt: now,
      };
      const filled = (await fillProductEn(env, product)).product;
      await repo.saveProduct(filled, [image, ...photos].map((v) => fromDataUrl(v)!), diagram ? fromDataUrl(diagram) : null);
      return json(env, { product: filled }, 201);
    }

    const target = pathname.match(/^\/api\/admin\/(products|orders|feedback|categories|reviews)\/([^/]+)$/);
    if (target) {
      const [, kind] = target;
      const id = decodeURIComponent(target[2]);

      if (kind === 'products' && request.method === 'PUT') {
        const old = await repo.product(id);
        if (!old) return json(env, { error: 'not_found' }, 404);
        const parsed = parseProduct(await readJson(request, PRODUCT_BODY_MAX), true);
        if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
        if (!(await repo.category(parsed.value.category))) return json(env, { errors: { category: 'invalid' } }, 400);
        const { image, photos, diagram, ...fields } = parsed.value;
        const stored = await repo.imagesOf(id);
        const pics = [image, ...photos].map((v) => resolveImage(v, stored));
        const plan = diagram ? resolveImage(diagram, stored) : null;
        if (pics.some((p) => !p)) return json(env, { errors: { photos: 'invalid' } }, 400);
        if (diagram && !plan) return json(env, { errors: { diagram: 'invalid' } }, 400);
        const product: Product = { ...fields, id, photos: photos.length, diagram: !!plan, rating: old.rating, createdAt: old.createdAt, updatedAt: new Date().toISOString() };
        const filled = (await fillProductEn(env, product)).product;
        await repo.saveProduct(filled, pics as Img[], plan);
        return json(env, { product: filled });
      }
      if (kind === 'products' && request.method === 'DELETE') {
        return (await repo.deleteProduct(id)) ? json(env, { ok: true }) : json(env, { error: 'not_found' }, 404);
      }
      if (kind === 'categories' && request.method === 'PUT') {
        if (!(await repo.category(id))) return json(env, { error: 'not_found' }, 404);
        const parsed = parseCategoryName(await readJson(request));
        if (!parsed.ok) return json(env, { errors: parsed.errors }, 400);
        const all = await repo.categories();
        if (all.some((c) => c.id !== id && c.name.toLowerCase() === parsed.value.toLowerCase())) return json(env, { errors: { name: 'taken' } }, 409);
        const nameEn = parsed.en || ((await translate(env, [parsed.value]))?.[0] ?? '').slice(0, 40);
        await repo.renameCategory(id, parsed.value, nameEn);
        return json(env, { category: await repo.category(id) });
      }
      if (kind === 'categories' && request.method === 'DELETE') {
        if (!(await repo.category(id))) return json(env, { error: 'not_found' }, 404);
        // Бараатай ангиллыг устгахгүй (эхлээд бараагаа өөр ангилалд шилжүүлэх эсвэл устгана)
        if (await repo.categoryUsed(id)) return json(env, { error: 'not_empty' }, 409);
        await repo.deleteCategory(id);
        return json(env, { ok: true });
      }
      if (kind === 'reviews' && request.method === 'DELETE') {
        return (await repo.deleteReview(id)) ? json(env, { ok: true }) : json(env, { error: 'not_found' }, 404);
      }
      if (kind === 'orders' && request.method === 'PUT') {
        const status = parseStatus(await readJson(request));
        if (!status) return json(env, { error: 'invalid_status' }, 400);
        const order = await repo.setOrderStatus(id, status);
        return order ? json(env, { order }) : json(env, { error: 'not_found' }, 404);
      }
      if (kind === 'feedback' && request.method === 'DELETE') {
        return (await repo.deleteFeedback(id)) ? json(env, { ok: true }) : json(env, { error: 'not_found' }, 404);
      }
    }
    return json(env, { error: 'not_found' }, 404);
  }

  return json(env, { error: 'not_found' }, 404);
}

export default { fetch: (request: Request, env: Env, ctx: Ctx) => handle(request, env, ctx) };
