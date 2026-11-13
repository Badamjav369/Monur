/** Сайтын ерөнхий тохиргоо. Нэр, localStorage түлхүүрүүд энд л байна. */
export const SITE = {
  name: 'monur',
  currency: '₮',
} as const;

export const STORAGE_KEYS = {
  lang: 'monur-lang',
  theme: 'monur-theme',
  cart: 'monur-cart',
  user: 'monur-user',
  token: 'monur-token',
} as const;
