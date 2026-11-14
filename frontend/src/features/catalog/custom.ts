import { useSyncExternalStore } from 'react';
import { API_URL, request } from '@/shared/api';

/** Барааны өнгө: суурь палитрын өнгө эсвэл админы нэмсэн (backend/src/types.ts-ийн ProductColor) */
export type CustomColor = { id: string; name: string; hex: string };

/** Ангилал (backend/src/types.ts-ийн Category). Админ нэмж, нэр солих, дараалал өөрчилнө */
export type CustomCategory = { id: string; name: string; nameEn: string; position: number };

/** Барааны англи хувилбар (backend ProductEn). Массивууд монгол хувилбартайгаа индексээр таарна; хоосон = монголоор */
export type CustomProductEn = {
  name: string; summary: string; description: string; highlights: string[]; care: string[];
  materials: { label: string; value: string }[]; colors: string[];
};

/** Бараа (backend/src/types.ts-ийн Product-тай ижил). Бүх бараа админы нэмсэн, өгөгдлийн сангаас ирнэ */
export type CustomProduct = {
  id: string;
  category: string;
  name: string;
  price: number;
  oldPrice?: number;
  summary: string;
  description: string;
  highlights: string[];
  care: string[];
  materials: { label: string; value: string }[];
  /** кг */
  weight?: number;
  lead: { min: number; max: number };
  colors: CustomColor[];
  photos: number;
  diagram: boolean;
  rating: { average: number; count: number };
  en?: CustomProductEn;
  createdAt: string;
  updatedAt: string;
};

let items: CustomProduct[] = [];
let cats: CustomCategory[] = [];
let ready = false;
let version = 0;
const listeners = new Set<() => void>();

const emit = () => { version += 1; listeners.forEach((fn) => fn()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

export const customProducts = () => items;
export const customCategories = () => cats;
export const catalogVersion = () => version;
/** Каталог ачаалж дууссан (амжилтгүй ч) эсэх: тэр хүртэл олдоогүй барааг "олдсонгүй" гэж харуулахгүй */
export const catalogReady = () => ready;
/** Backend-ээс амжилттай ачаалсан эсэх (сагсыг цэвэрлэхэд найдах) */
let synced = false;
export const catalogSynced = () => synced;
/** v = барааны updatedAt: засварласны дараа хөтчийн кэш шинэ зургийг татна */
const ver = (v?: string) => (v ? `?v=${encodeURIComponent(v)}` : '');
export const productImage = (id: string, n = 0, v?: string) => `${API_URL}/api/products/${encodeURIComponent(id)}/image${n ? `/${n}` : ''}${ver(v)}`;
export const productDiagram = (id: string, v?: string) => `${API_URL}/api/products/${encodeURIComponent(id)}/diagram${ver(v)}`;

/** Админы нэмсэн өнгөнүүд (id → өнгө): getColor() суурь палитраас олдохгүй өнгийг эндээс хайна */
export const customColor = (id: string): CustomColor | undefined => {
  for (const p of items) { const c = p.colors.find((x) => x.id === id); if (c) return c; }
  return undefined;
};

export function setCustomProducts(next: CustomProduct[]) { items = next; emit(); }
export function setCustomCategories(next: CustomCategory[]) { cats = next; emit(); }

/** Апп эхлэхэд нэг удаа: ангилал + бараа. Backend ажиллахгүй бол хоосон каталог */
export async function loadCatalog(): Promise<void> {
  try {
    const data = await request<{ categories: CustomCategory[]; products: CustomProduct[] }>('/api/catalog');
    items = data.products;
    cats = data.categories;
    synced = true;
  } catch { /* backend ажиллахгүй байна */ }
  ready = true;
  emit();
}

/** Каталог өөрчлөгдөхөд (ачаалагдах, админ нэмэх/засах/устгах) компонентыг дахин зурна */
export function useCatalog(): number {
  return useSyncExternalStore(subscribe, catalogVersion);
}
