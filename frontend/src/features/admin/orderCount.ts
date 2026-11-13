import { useEffect, useSyncExternalStore } from 'react';
import { getToken } from '@/features/auth';
import { adminApi } from './api';

/** Шинэ (хүлээгдэж буй) захиалгын тоо — header-ийн товч дээр. Захиалгын хуудас шинэчилнэ. */
let count: number | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

export function setNewOrders(n: number | null) { count = n; listeners.forEach((fn) => fn()); }

export function useNewOrders(): number {
  const n = useSyncExternalStore(subscribe, () => count);
  useEffect(() => {
    if (count === null) {
      adminApi.orders(getToken()).then((r) => setNewOrders(r.orders.filter((o) => o.status === 'new').length)).catch(() => {});
    }
    return () => setNewOrders(null); // гарахад (өөр админ нэвтэрвэл дахин тоолно)
  }, []);
  return n ?? 0;
}
