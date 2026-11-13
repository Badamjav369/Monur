import { useSyncExternalStore } from 'react';
import { request } from '@/shared/api';

/** Сайтын нийтийн мэдээлэл (backend /api/site): footer-т харагдана, админ профайлаасаа засна */
export type SiteInfo = { phone: string; email: string; address: string; facebook: string; instagram: string };

export const EMPTY_SITE: SiteInfo = { phone: '', email: '', address: '', facebook: '', instagram: '' };

let site = EMPTY_SITE;
let loaded = false;
const listeners = new Set<() => void>();

export function setSite(next: SiteInfo) { site = next; listeners.forEach((fn) => fn()); }

// Анх ашиглах үед нэг удаа ачаална (backend ажиллахгүй бол хоосон — footer-т харагдахгүй)
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  if (!loaded) { loaded = true; request<{ site: SiteInfo }>('/api/site').then((r) => setSite(r.site)).catch(() => {}); }
  return () => { listeners.delete(fn); };
};

export const useSite = () => useSyncExternalStore(subscribe, () => site);
