/**
 * Backend-тэй ярих ганц цэг. Frontend өөр өгөгдөл рүү шууд fetch хийхгүй.
 * - хөгжүүлэлт: хоосон (vite.config.ts-ийн /api proxy → backend)
 * - үйлдвэрлэл: VITE_API_URL=https://<backend-domain> (frontend/.env.production)
 */
export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;
  /** Талбар бүрийн алдааны код (backend validate.ts) */
  readonly errors?: Record<string, string>;
  /** Ерөнхий алдааны код: unverified, too_many, terms_required ... */
  readonly code?: string;

  constructor(status: number, errors?: Record<string, string>, code?: string) {
    super(`API ${status}`);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; token?: string | null };

/** Сүлжээний алдаа энгийн `TypeError`-оор, backend-ийн алдаа `ApiError`-оор гарна. */
export async function request<T>(path: string, { method = 'GET', body, token }: Options = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.errors, typeof data?.error === 'string' ? data.error : undefined);
  return data as T;
}
