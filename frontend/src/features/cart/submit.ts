import { request } from '@/shared/api';
import { getToken } from '@/features/auth';
import { getProduct } from '@/features/catalog';
import type { OrderRequest } from './types';

/**
 * Захиалга илгээх цорын ганц цэг: backend-ийн /api/orders. Захиалагчийн мэдээллийг сервер нэвтэрсэн хэрэглэгчийн
 * профайлаас, барааны нэр, үнийг өгөгдлийн сангаас авна (захиалах үеийн хуулбар). Энд зөвхөн бараа, тоо, өнгө.
 */
export async function submitOrder(order: OrderRequest): Promise<void> {
  // Каталогоос устсан барааг илгээхгүй (сагсанд ч харагдахгүй)
  const lines = order.lines.filter((line) => getProduct(line.id)).map((line) => ({ id: line.id, qty: line.qty, ...(line.color ? { color: line.color } : {}) }));
  await request('/api/orders', { method: 'POST', token: getToken(), body: { lines } });
}
