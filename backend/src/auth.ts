/** Гарын үсэгтэй token: base64url(payload).base64url(HMAC-SHA256). JWT-ийн хялбаршуулсан хувилбар. */

const DEV_SECRET = 'monur-dev-secret-change-me';
const enc = new TextEncoder();

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function key(secret: string | undefined) {
  return crypto.subtle.importKey('raw', enc.encode(secret || DEV_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signToken(userId: string, secret: string | undefined, ttlSeconds = 60 * 60 * 24 * 30): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload = b64(enc.encode(JSON.stringify({ sub: userId, iat: now, exp: now + ttlSeconds })));
  const sig = await crypto.subtle.sign('HMAC', await key(secret), enc.encode(payload));
  return `${payload}.${b64(new Uint8Array(sig))}`;
}

/** Хүчинтэй бол хэрэглэгчийн id ба олгосон хугацаа (iat, unix сек), үгүй бол null */
export async function verifyToken(token: string, secret: string | undefined): Promise<{ sub: string; iat: number } | null> {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(secret), unb64(sig), enc.encode(payload));
    if (!ok) return null;
    const { sub, exp, iat } = JSON.parse(new TextDecoder().decode(unb64(payload)));
    return typeof sub === 'string' && typeof exp === 'number' && exp > Date.now() / 1000 ? { sub, iat: typeof iat === 'number' ? iat : 0 } : null;
  } catch {
    return null;
  }
}

/** Нууц үгийн хэш: PBKDF2-SHA256 (Workers-ийн дээд хязгаар 100k давталт) */
const ITERATIONS = 100_000;

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, base, 256));
}

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.reduce((diff, x, i) => diff | (x ^ b[i]), 0) === 0;

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), hash: b64(await derive(password, salt)) };
}

export async function verifyPassword(password: string, cred: { salt: string; hash: string }): Promise<boolean> {
  return same(await derive(password, unb64(cred.salt)), unb64(cred.hash));
}

/** Тогтмол хугацааны харьцуулалт (env-ийн админ нууц үгэнд) */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const d = async (x: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(x)));
  return same(await d(a), await d(b));
}

/** Нууц үг сэргээх token (URL-д) ба түүний хадгалах хэш */
export const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export async function sha256(text: string): Promise<string> {
  return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
}
