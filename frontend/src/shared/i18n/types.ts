export type Lang = 'mn' | 'en';
export const LANGS: Lang[] = ['mn', 'en'];

/** Өгөгдөл дээрх орчуулгатай текст (бүтээгдэхүүний нэр гэх мэт) */
export type L10n = Record<Lang, string>;
