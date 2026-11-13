/** localStorage-ээс аюулгүй унших/бичих (private mode-д алдаа шидэхгүй) */
export function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    if (v && allowed.includes(v)) return v;
  } catch { /* ignore */ }
  return fallback;
}

export function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}
