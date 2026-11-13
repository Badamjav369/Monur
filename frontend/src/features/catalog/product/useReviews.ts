import { useCallback, useEffect, useState } from 'react';
import { API_URL, ApiError, request } from '@/shared/api';
import { getToken, useAuth } from '@/features/auth';
import { customProducts, setCustomProducts } from '../custom';

export type ReviewItem = { id: string; name: string; rating: number; text: string; image: boolean; createdAt: string; updatedAt: string; mine: boolean };
/** ok — бичиж болно; login — нэвтрээгүй; verify — и-мэйл баталгаажаагүй; order — энэ барааг захиалаагүй; admin — админ */
export type ReviewAccess = 'ok' | 'login' | 'verify' | 'order' | 'admin';
export type ReviewData = { rating: { average: number; count: number; distribution: number[] }; reviews: ReviewItem[]; access: ReviewAccess };

export const reviewImage = (r: ReviewItem) => `${API_URL}/api/reviews/${encodeURIComponent(r.id)}/image?v=${encodeURIComponent(r.updatedAt)}`;

const path = (id: string) => `/api/products/${encodeURIComponent(id)}/reviews`;

/**
 * Барааны үнэлгээ backend-ээс (/api/products/:id/reviews). Хэрэглэгч солигдоход (нэвтрэх/гарах) дахин татна.
 * Бичих, засах, устгасны дараа каталогийн үнэлгээний товчийг (карт дээрх) шинэчилнэ.
 */
export function useReviews(productId: string) {
  const { user } = useAuth();
  const [data, setData] = useState<ReviewData | null>(null);

  const apply = useCallback((next: ReviewData) => {
    setData(next);
    const { average, count } = next.rating;
    setCustomProducts(customProducts().map((p) => (p.id === productId ? { ...p, rating: { average, count } } : p)));
  }, [productId]);

  useEffect(() => {
    let live = true;
    request<ReviewData>(path(productId), { token: getToken() }).then((d) => { if (live) setData(d); }, () => { /* сүлжээний алдаа: хоосон */ });
    return () => { live = false; };
  }, [productId, user?.id, user?.verified]);

  /** image: '' (зураггүй) | 'keep' (хуучнаа үлдээх) | data URL. Алдаа гарвал талбарын алдаа эсвэл null */
  const save = useCallback(async (rating: number, text: string, image: string): Promise<Record<string, string> | null> => {
    try {
      apply(await request<ReviewData>(path(productId), { method: 'PUT', token: getToken(), body: { rating, text, image } }));
      return null;
    } catch (e) {
      return e instanceof ApiError && e.errors ? e.errors : {};
    }
  }, [productId, apply]);

  const remove = useCallback(async () => {
    try { apply(await request<ReviewData>(path(productId), { method: 'DELETE', token: getToken() })); return true; } catch { return false; }
  }, [productId, apply]);

  /** Админ: зохисгүй үнэлгээг устгана */
  const moderate = useCallback(async (id: string) => {
    try {
      await request(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE', token: getToken() });
      apply(await request<ReviewData>(path(productId), { token: getToken() }));
      return true;
    } catch { return false; }
  }, [productId, apply]);

  return { data, save, remove, moderate };
}
