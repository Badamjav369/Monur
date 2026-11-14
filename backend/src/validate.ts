import type { OrderStatus, Product, ProductEn, Profile, SiteInfo } from './types.ts';

export type ProfileErrors = Partial<Record<keyof Profile, 'required' | 'too_long' | 'invalid' | 'taken'>>;

export type Parsed<T> = { ok: true; value: T } | { ok: false; errors: ProfileErrors };

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9 \-()]{5,19}$/;

export type AuthErrors = Partial<Record<'name' | 'email' | 'password' | 'phone' | 'address' | 'accept', 'required' | 'too_long' | 'too_short' | 'invalid' | 'taken'>>;

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 100;

const emailError = (email: string): AuthErrors['email'] => (!email ? 'required' : email.length > 100 ? 'too_long' : !EMAIL.test(email) ? 'invalid' : undefined);

/** Нэвтрэх: имэйл (жижиг үсгээр) + нууц үг. Нууц үгийн урт зөвхөн бүртгэлд шалгагдана. */
export function parseLogin(input: unknown): { ok: true; value: { email: string; password: string } } | { ok: false; errors: AuthErrors } {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const email = str(raw.email).toLowerCase();
  const password = typeof raw.password === 'string' ? raw.password : '';
  const errors: AuthErrors = {};
  const e = emailError(email);
  if (e) errors.email = e;
  if (!password) errors.password = 'required';
  else if (password.length > PASSWORD_MAX) errors.password = 'too_long';
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { email, password } };
}

type Registration = { name: string; email: string; password: string; phone: string; address: string };

/** Бүртгэл: нэр, и-мэйл, нууц үг (≥ 8), утас, хаяг — бүгд заавал; үйлчилгээний нөхцөлийг зөвшөөрсөн (accept: true) */
export function parseRegister(input: unknown): { ok: true; value: Registration } | { ok: false; errors: AuthErrors } {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const login = parseLogin(input);
  const name = str(raw.name);
  const phone = str(raw.phone);
  const address = str(raw.address);
  const errors: AuthErrors = login.ok ? {} : { ...login.errors };

  if (!name) errors.name = 'required';
  else if (name.length > 50) errors.name = 'too_long';

  if (!phone) errors.phone = 'required';
  else if (!PHONE.test(phone)) errors.phone = 'invalid';

  if (!address) errors.address = 'required';
  else if (address.length > 200) errors.address = 'too_long';

  const password = typeof raw.password === 'string' ? raw.password : '';
  if (password && password.length < PASSWORD_MIN) errors.password = 'too_short';
  if (raw.accept !== true) errors.accept = 'required';

  return Object.keys(errors).length || !login.ok ? { ok: false, errors } : { ok: true, value: { name, phone, address, ...login.value } };
}

/** Профайлын талбаруудыг шалгана. Алдаа нь орчуулагдах код (frontend өөрөө текст болгоно). */
export function parseProfile(input: unknown): Parsed<Profile> {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const value: Profile = { name: str(raw.name), email: str(raw.email), phone: str(raw.phone), address: str(raw.address) };
  const errors: ProfileErrors = {};

  if (!value.name) errors.name = 'required';
  else if (value.name.length > 50) errors.name = 'too_long';

  if (value.email.length > 100) errors.email = 'too_long';
  else if (value.email && !EMAIL.test(value.email)) errors.email = 'invalid';

  if (value.phone && !PHONE.test(value.phone)) errors.phone = 'invalid';

  if (value.address.length > 200) errors.address = 'too_long';

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

/* ---------- Бараа (админ) ---------- */

type Code = 'required' | 'too_long' | 'invalid';
export type ProductErrors = Partial<Record<
  'name' | 'nameEn' | 'category' | 'price' | 'oldPrice' | 'summary' | 'description' | 'highlights' | 'care' | 'materials' | 'weight' | 'lead' | 'colors' | 'image' | 'photos' | 'diagram',
  Code
>>;

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'photos' | 'diagram' | 'rating'> & { image: string; photos: string[]; diagram?: string };

const IMAGE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const IMAGE_MAX = 1_500_000; // тэмдэгт (~1 MB зураг)
const MAX_PHOTOS = 8; // үндсэн зургаас гадна
const KEY = /^[a-z0-9-]{1,40}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
const obj = (v: unknown) => (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Зургийн data URL ('ok' | алдааны код). Засварт хуучин зургийг 'keep:N' / 'keep'-ээр заана */
const KEEP = /^keep(?::\d{1,2})?$/;
const imageCode = (v: unknown, edit = false): 'ok' | Code => (edit && typeof v === 'string' && KEEP.test(v) ? 'ok' : typeof v !== 'string' || !v ? 'required' : v.length > IMAGE_MAX ? 'too_long' : IMAGE.test(v) ? 'ok' : 'invalid');

/** Мөр бүр богино текст (хоосныг орхино), хамгийн ихдээ 8 */
function texts(v: unknown, max: number): string[] | null {
  const out = list(v).map(str).filter(Boolean);
  return out.length > 8 || out.some((t) => t.length > max) ? null : out;
}

/** Англи мөрүүдийг монгол мөрүүдтэйгээ (хоосныг нь орхисны дараа) индексээр тааруулна */
const aligned = <T>(mn: unknown[], en: unknown[], pick: (v: unknown) => T, keep: (v: unknown) => boolean = (v) => !!str(v)): T[] =>
  mn.flatMap((m, i) => (keep(m) ? [pick(en[i])] : []));

/** Англи хувилбар: бүх талбар заавал биш (хоосон = монголоор харуулна). Хэт урт бол null */
function parseEn(raw: Record<string, unknown>, mn: { highlights: unknown; care: unknown; materials: unknown; colors: unknown }): ProductEn | null {
  const en = obj(raw.en);
  const name = str(en.name);
  const summary = str(en.summary);
  const description = str(en.description);
  const line = (v: unknown) => str(v).slice(0, 120);
  const pair = (v: unknown) => ({ label: str(obj(v).label).slice(0, 60), value: str(obj(v).value).slice(0, 120) });
  if (name.length > 80 || summary.length > 160 || description.length > 1000) return null;
  const materialsMn = list(mn.materials);
  return {
    name, summary, description,
    highlights: aligned(list(mn.highlights), list(en.highlights), line),
    care: aligned(list(mn.care), list(en.care), line),
    materials: aligned(materialsMn, list(en.materials), pair, (m) => !!(str(obj(m).label) || str(obj(m).value))),
    colors: list(mn.colors).map((_, i) => str(list(en.colors)[i]).slice(0, 30)),
  };
}

export function parseProduct(input: unknown, edit = false): { ok: true; value: ProductInput } | { ok: false; errors: ProductErrors } {
  const raw = obj(input);
  const lead = obj(raw.lead);
  const errors: ProductErrors = {};

  const name = str(raw.name);
  if (!name) errors.name = 'required';
  else if (name.length > 80) errors.name = 'too_long';

  const category = str(raw.category);
  if (!KEY.test(category)) errors.category = 'invalid';

  const price = num(raw.price);
  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000_000) errors.price = 'invalid';

  let oldPrice: number | undefined;
  if (raw.oldPrice !== undefined && raw.oldPrice !== null && String(raw.oldPrice).trim() !== '') {
    oldPrice = num(raw.oldPrice);
    if (!Number.isFinite(oldPrice) || oldPrice <= price || oldPrice > 1_000_000_000) errors.oldPrice = 'invalid';
  }

  const summary = str(raw.summary);
  if (!summary) errors.summary = 'required';
  else if (summary.length > 160) errors.summary = 'too_long';

  const description = str(raw.description);
  if (!description) errors.description = 'required';
  else if (description.length > 1000) errors.description = 'too_long';

  const highlights = texts(raw.highlights, 120);
  if (!highlights) errors.highlights = 'too_long';
  const care = texts(raw.care, 120);
  if (!care) errors.care = 'too_long';

  const materials = list(raw.materials).map((m) => ({ label: str(obj(m).label), value: str(obj(m).value) })).filter((m) => m.label || m.value);
  if (materials.length === 0) errors.materials = 'required';
  else if (materials.length > 8 || materials.some((m) => !m.label || !m.value || m.label.length > 60 || m.value.length > 120)) errors.materials = 'invalid';

  let weight: number | undefined;
  if (raw.weight !== undefined && raw.weight !== null && String(raw.weight).trim() !== '') {
    weight = num(raw.weight);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 10_000) errors.weight = 'invalid';
  }

  const min = num(lead.min);
  const max = num(lead.max);
  if (![min, max].every((n) => Number.isInteger(n) && n >= 1 && n <= 365) || min > max) errors.lead = 'invalid';

  const colorsRaw = list(raw.colors);
  const colors = colorsRaw.map((c) => ({ id: str(obj(c).id), name: str(obj(c).name), hex: str(obj(c).hex).toLowerCase() }));
  if (colors.length === 0) errors.colors = 'required';
  else if (colors.length > 12 || colors.some((c) => !KEY.test(c.id) || !c.name || c.name.length > 30 || !HEX.test(c.hex)) || new Set(colors.map((c) => c.id)).size !== colors.length) errors.colors = 'invalid';

  const en = parseEn(raw, { highlights: raw.highlights, care: raw.care, materials: raw.materials, colors: raw.colors });
  if (!en) errors.nameEn = 'too_long';

  const main = imageCode(raw.image, edit);
  if (main !== 'ok') errors.image = main;

  const photosRaw = list(raw.photos);
  if (photosRaw.length > MAX_PHOTOS || photosRaw.some((p) => imageCode(p, edit) !== 'ok')) errors.photos = 'invalid';

  let diagram: string | undefined;
  if (raw.diagram !== undefined && raw.diagram !== null && raw.diagram !== '') {
    const code = imageCode(raw.diagram, edit);
    if (code !== 'ok') errors.diagram = code;
    else diagram = raw.diagram as string;
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name, category, price: Math.round(price), ...(oldPrice ? { oldPrice: Math.round(oldPrice) } : {}), summary, description,
      highlights: highlights!, care: care!, materials, en: en!,
      ...(weight ? { weight: Math.round(weight * 10) / 10 } : {}),
      lead: { min, max }, colors, image: raw.image as string, photos: photosRaw as string[], ...(diagram ? { diagram } : {}),
    },
  };
}

/* ---------- Захиалга ---------- */

/** Захиалгын мөр: барааны id, тоо, өнгө. Нэр, үнийг сервер өгөгдлийн сангаас авна (хэрэглэгч үнэ өөрчилж чадахгүй) */
export type OrderItem = { id: string; qty: number; color?: string };

/** 1–50 мөр */
export function parseOrderLines(input: unknown): OrderItem[] | null {
  const raw = (input as { lines?: unknown } | null)?.lines;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) return null;
  const lines: OrderItem[] = [];
  for (const item of raw) {
    const l = obj(item);
    const id = str(l.id);
    const qty = num(l.qty);
    const color = str(l.color);
    if (!id || id.length > 60) return null;
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return null;
    if (color.length > 30) return null;
    lines.push({ id, qty, ...(color ? { color } : {}) });
  }
  return lines;
}

export function parseStatus(input: unknown): OrderStatus | null {
  const s = (input as { status?: unknown } | null)?.status;
  return s === 'new' || s === 'done' ? s : null;
}

/* ---------- Нууц үг солих ---------- */

export type PasswordErrors = Partial<Record<'current' | 'next', 'required' | 'too_long' | 'too_short' | 'wrong'>>;

/** { current, next }: шинэ нууц үг ≥ 8. Одоогийнх (нууц үггүй Google хэрэглэгчээс бусад) заавал — index.ts шалгана */
export function parsePassword(input: unknown): { ok: true; value: { current: string; next: string } } | { ok: false; errors: PasswordErrors } {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const current = typeof raw.current === 'string' ? raw.current : '';
  const next = typeof raw.next === 'string' ? raw.next : '';
  const errors: PasswordErrors = {};
  if (current.length > PASSWORD_MAX) errors.current = 'too_long';
  if (!next) errors.next = 'required';
  else if (next.length < PASSWORD_MIN) errors.next = 'too_short';
  else if (next.length > PASSWORD_MAX) errors.next = 'too_long';
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { current, next } };
}

/* ---------- Сайтын мэдээлэл ---------- */

export type SiteErrors = Partial<Record<keyof SiteInfo, 'too_long' | 'invalid'>>;
const URL_RE = /^https?:\/\/\S+$/i;

/** Бүх талбар заавал биш. Холбоосууд http(s)://… */
export function parseSite(input: unknown): { ok: true; value: SiteInfo } | { ok: false; errors: SiteErrors } {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const v: SiteInfo = { phone: str(raw.phone), email: str(raw.email).toLowerCase(), address: str(raw.address), facebook: str(raw.facebook), instagram: str(raw.instagram) };
  const errors: SiteErrors = {};
  if (v.phone && !PHONE.test(v.phone)) errors.phone = 'invalid';
  if (v.email && (v.email.length > 100 ? (errors.email = 'too_long') : !EMAIL.test(v.email))) errors.email ??= 'invalid';
  if (v.address.length > 200) errors.address = 'too_long';
  for (const k of ['facebook', 'instagram'] as const) {
    if (v[k].length > 200) errors[k] = 'too_long';
    else if (v[k] && !URL_RE.test(v[k])) errors[k] = 'invalid';
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: v };
}

/* ---------- Санал хүсэлт ---------- */

/** { message (≤ 1000), page (≤ 200, заавал биш) } */
export function parseFeedback(input: unknown): { message: string; page: string } | null {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const message = str(raw.message);
  const page = str(raw.page).slice(0, 200);
  return message && message.length <= 1000 ? { message, page } : null;
}

/* ---------- Ангилал ---------- */

/** Ангиллын нэр: 1–40 тэмдэгт */
export function parseCategoryName(input: unknown): { ok: true; value: string; en: string } | { ok: false; errors: { name: Code } } {
  const name = str(obj(input).name).replace(/\s+/g, ' ');
  const en = str(obj(input).nameEn).replace(/\s+/g, ' ');
  if (!name) return { ok: false, errors: { name: 'required' } };
  if (name.length > 40 || en.length > 40) return { ok: false, errors: { name: 'too_long' } };
  return { ok: true, value: name, en };
}

/* ---------- Үнэлгээ ---------- */

export type ReviewErrors = Partial<Record<'rating' | 'text' | 'image', Code>>;

/** 1–5 од, 1–500 тэмдэгт сэтгэгдэл, зураг: '' (байхгүй) | 'keep' (хуучнаа үлдээх) | data URL */
export function parseReview(input: unknown): { ok: true; value: { rating: number; text: string; image: string } } | { ok: false; errors: ReviewErrors } {
  const raw = obj(input);
  const rating = num(raw.rating);
  const text = str(raw.text);
  const image = typeof raw.image === 'string' ? raw.image : '';
  const errors: ReviewErrors = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'invalid';
  if (!text) errors.text = 'required';
  else if (text.length > 500) errors.text = 'too_long';
  if (image && image !== 'keep') {
    const code = imageCode(image);
    if (code !== 'ok') errors.image = code;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { rating, text, image } };
}
