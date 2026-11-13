import type { L10n } from '@/shared/i18n';

export type Product = { id: string; name: L10n; img: string };
export type Category = { id: string; name: L10n; products: Product[] };

export type Color = { id: string; name: L10n; hex: string };
export type Spec = { label: L10n; value: L10n };


/** Бүтээгдэхүүний дэлгэрэнгүй мэдээлэл (бүтээгдэхүүний хуудас) */
export type ProductDetails = {
  price: number;
  /** Хямдралтай бол өмнөх үнэ */
  oldPrice?: number;
  summary: L10n;
  description: L10n;
  highlights: L10n[];
  care: L10n[];
  /** Сонгох боломжтой өнгөний id (data/options.ts) */
  colors: string[];
  /** кг */
  weight?: number;
  materials: Spec[];
  /** Захиалгаар бэлэн болох хоног */
  lead: { min: number; max: number };
  /** Үнэлгээний товч (дэлгэрэнгүйг product/useReviews backend-ээс татна) */
  rating: { average: number; count: number };
  /** Зургууд: эхнийх нь үндсэн */
  images: string[];
  /** Админы оруулсан хэмжээний зураг */
  diagram?: string;
};
