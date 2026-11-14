import type { Env, Product, ProductEn } from './types.ts';

/** Нэг хүсэлтэд хийх орчуулгын дээд тоо (Worker-ийн subrequest хязгаараас хамгаална) */
export const TRANSLATE_LIMIT = 40;

const MODEL = '@cf/meta/m2m100-1.2b';
const CHUNK = 300;

/** Урт текстийг өгүүлбэрээр нь ~300 тэмдэгт хүртэл хэсэглэнэ (загвар урт оролтыг таслах тул) */
function chunks(text: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (const part of text.split(/(?<=[.!?。])\s+/)) {
    if (cur && cur.length + part.length + 1 > CHUNK) { out.push(cur); cur = part; } else cur = cur ? `${cur} ${part}` : part;
  }
  if (cur) out.push(cur);
  return out;
}

async function one(env: Env, text: string): Promise<string> {
  try {
    const parts = await Promise.all(chunks(text).map(async (t) => {
      const r = (await env.AI!.run(MODEL, { text: t, source_lang: 'mn', target_lang: 'en' })) as { translated_text?: string };
      return (r.translated_text ?? '').trim();
    }));
    return parts.join(' ').trim();
  } catch {
    return '';
  }
}

/** Монгол → англи. AI холбоогүй бол null; амжилтгүй мөр '' (англи хоосон бол монголоор харагдана) */
export async function translate(env: Env, texts: string[]): Promise<string[] | null> {
  if (!env.AI) return null;
  return Promise.all(texts.map((t) => (t.trim() ? one(env, t) : Promise.resolve(''))));
}

type Job = { src: string; max: number; set: (v: string) => void };

/** Монгол талбар байгаа ч англи нь хоосон талбаруудыг орчуулна (дээд тал нь `limit`). Хэдийг орчуулсан, хэд үлдсэнийг буцаана */
export async function fillProductEn(env: Env, p: Product, limit = TRANSLATE_LIMIT): Promise<{ product: Product; done: number; left: number }> {
  const cur: Partial<ProductEn> = p.en ?? {};
  const en: ProductEn = {
    name: cur.name ?? '', summary: cur.summary ?? '', description: cur.description ?? '',
    highlights: p.highlights.map((_, i) => cur.highlights?.[i] ?? ''),
    care: p.care.map((_, i) => cur.care?.[i] ?? ''),
    materials: p.materials.map((_, i) => ({ label: cur.materials?.[i]?.label ?? '', value: cur.materials?.[i]?.value ?? '' })),
    colors: p.colors.map((_, i) => cur.colors?.[i] ?? ''),
  };
  const jobs: Job[] = [];
  const add = (src: string, have: string, max: number, set: (v: string) => void) => { if (src.trim() && !have) jobs.push({ src, max, set }); };
  add(p.name, en.name, 80, (v) => (en.name = v));
  add(p.summary, en.summary, 160, (v) => (en.summary = v));
  add(p.description, en.description, 1000, (v) => (en.description = v));
  p.highlights.forEach((t, i) => add(t, en.highlights[i], 120, (v) => (en.highlights[i] = v)));
  p.care.forEach((t, i) => add(t, en.care[i], 120, (v) => (en.care[i] = v)));
  p.materials.forEach((m, i) => {
    add(m.label, en.materials[i].label, 60, (v) => (en.materials[i].label = v));
    add(m.value, en.materials[i].value, 120, (v) => (en.materials[i].value = v));
  });
  p.colors.forEach((c, i) => add(c.name, en.colors[i], 30, (v) => (en.colors[i] = v)));

  const todo = jobs.slice(0, limit);
  const out = (await translate(env, todo.map((j) => j.src))) ?? [];
  todo.forEach((j, i) => { if (out[i]) j.set(out[i].slice(0, j.max)); });
  return { product: { ...p, en }, done: todo.length, left: jobs.length - todo.length };
}
