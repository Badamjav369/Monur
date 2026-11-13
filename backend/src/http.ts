import type { Env } from './types.ts';

function cors(env: Env): Record<string, string> {
  return {
    'access-control-allow-origin': env.ALLOWED_ORIGIN || '*',
    'access-control-allow-methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
  };
}

export function json(env: Env, data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...cors(env), ...extra },
  });
}

export const preflight = (env: Env) => new Response(null, { status: 204, headers: cors(env) });

/** Хэт том биетэй хүсэлтийг уншихгүй (null). Барааны зурагтай хүсэлтэд max-ийг томруулна */
export async function readJson(request: Request, max = 2_000_000): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return null;
  try {
    const text = await request.text();
    return text.length > max ? null : JSON.parse(text);
  } catch {
    return null;
  }
}
