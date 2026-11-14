import { request } from '@/shared/api';
import type { CustomCategory, CustomProduct } from '@/features/catalog';
import type { Order, OrderStatus, ProductForm } from './types';

/** Формын утгыг backend-ийн хэлбэрт. Засварт хуучин зураг 'keep:N' / 'keep' (formFromProduct-д тавигдана) */
const productBody = (f: ProductForm) => ({
  name: f.name, category: f.category, price: f.price, oldPrice: f.oldPrice, summary: f.summary, description: f.description,
  highlights: f.highlights, care: f.care, materials: f.materials, weight: f.weight,
  lead: { min: f.leadMin, max: f.leadMax },
  en: {
    ...f.en,
    highlights: f.highlights.map((_, i) => f.en.highlights[i] ?? ''),
    care: f.care.map((_, i) => f.en.care[i] ?? ''),
    materials: f.materials.map((_, i) => f.en.materials[i] ?? { label: '', value: '' }),
    colors: f.colors.map((c) => f.en.colors[c.id] ?? ''),
  },
  colors: f.colors, image: f.photos[0] ?? '', photos: f.photos.slice(1), diagram: f.diagram,
});

/** Админы хүсэлтүүд (backend /api/admin/*) — token заавал, админ биш бол 403 */
export const adminApi = {
  orders: (token: string | null) => request<{ orders: Order[] }>('/api/admin/orders', { token }),
  setStatus: (token: string | null, id: string, status: OrderStatus) =>
    request<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'PUT', token, body: { status } }),
  addProduct: (token: string | null, f: ProductForm) =>
    request<{ product: CustomProduct }>('/api/admin/products', { method: 'POST', token, body: productBody(f) }),
  updateProduct: (token: string | null, id: string, f: ProductForm) =>
    request<{ product: CustomProduct }>(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', token, body: productBody(f) }),
  removeProduct: (token: string | null, id: string) => request<{ ok: true }>(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  /** nameEn хоосон бол сервер автоматаар орчуулна */
  addCategory: (token: string | null, name: string, nameEn = '') => request<{ category: CustomCategory }>('/api/admin/categories', { method: 'POST', token, body: { name, nameEn } }),
  renameCategory: (token: string | null, id: string, name: string, nameEn = '') =>
    request<{ category: CustomCategory }>(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'PUT', token, body: { name, nameEn } }),
  /** Монгол → англи (дээд тал нь 40 мөр) */
  translate: (token: string | null, texts: string[]) => request<{ texts: string[] }>('/api/admin/translate', { method: 'POST', token, body: { texts } }),
  /** Шинэ дарааллаар (бүх ангиллын id) */
  orderCategories: (token: string | null, ids: string[]) => request<{ categories: CustomCategory[] }>('/api/admin/categories', { method: 'PUT', token, body: { ids } }),
  removeCategory: (token: string | null, id: string) => request<{ ok: true }>(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
};
