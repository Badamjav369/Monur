import { SITE } from '@/shared/config';
import type { Lang } from '@/shared/i18n';

/** 1850000 → "1,850,000₮" */
export const formatPrice = (n: number) => `${new Intl.NumberFormat('en-US').format(n)}${SITE.currency}`;

/** "2026-10-28" → mn: "2026.10.28", en: "Oct 28, 2026" */
export function formatDate(iso: string, lang: Lang) {
  if (lang === 'mn') return iso.replaceAll('-', '.');
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
