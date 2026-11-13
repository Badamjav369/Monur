import type { L10n } from '@/shared/i18n';
import type { Category, Product } from './types';

export type CategoryFilter = 'all' | string;

const norm = (s: string) => s.toLocaleLowerCase().trim();
const hay = (...parts: L10n[]) => norm(parts.map((p) => `${p.mn} ${p.en}`).join(' '));

/** Хайлтын үгс бүгд (нэр, ангиллын нэр; MN болон EN) дотор байвал таарна. */
export function matches(product: Product, category: Category, query: string): boolean {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const h = hay(product.name, category.name);
  return tokens.every((t) => h.includes(t));
}

export type Group = { category: Category; products: Product[] };

/** Хайлтаар шүүсэн бүлгүүд (ангиллын сонголтыг энд хэрэглэхгүй — chip-ийн тоонд хэрэгтэй). */
export const searchGroups = (categories: Category[], query: string): Group[] =>
  categories.map((category) => ({ category, products: category.products.filter((p) => matches(p, category, query)) }));
