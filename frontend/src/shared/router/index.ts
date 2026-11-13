/**
 * Хялбар path чиглүүлэлт (/product/<id>, /profile). Хуудас дахин ачаалахгүйгээр history.pushState ашиглана.
 * Хайлтын систем, хуваалцсан холбоос бодит URL-тай болно (Cloudflare/vite SPA fallback index.html буцаана).
 */
const EVENT = 'monur:navigate';

export const paths = {
  home: '/',
  profile: '/profile',
  /** Админ: захиалга */
  admin: '/admin',
  /** Админ: бараа нэмэх */
  adminAdd: '/admin/add',
  /** Админ: ангилал удирдах */
  adminCategories: '/admin/categories',
  /** Админ: бараа засах */
  adminEdit: (id: string) => `/admin/edit/${encodeURIComponent(id)}`,
  /** Нууц үг сэргээх (и-мэйлийн холбоос) */
  reset: '/reset',
  /** И-мэйл баталгаажуулах (и-мэйлийн холбоос) */
  verify: '/verify',
  /** Үйлчилгээний нөхцөл, нууцлалын бодлого */
  terms: '/terms',
  product: (id: string) => `/product/${encodeURIComponent(id)}`,
  /** нүүр хуудасны хэсэг (#catalog, #contact, #top) — өөр хуудаснаас ч ажиллана */
  section: (id: string) => `/#${id}`,
};

export function navigate(href: string, { replace = false } = {}) {
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) { window.location.assign(url.href); return; }
  window.history[replace ? 'replaceState' : 'pushState']({ monur: true }, '', url.pathname + url.search + url.hash);
  window.dispatchEvent(new Event(EVENT));
}

/** Өмнөх хуудас руу; түүх байхгүй (холбоосоор шууд орсон) бол `fallback` руу */
export function goBack(fallback: string) {
  if (window.history.state?.monur) window.history.back();
  else navigate(fallback);
}

/** Чиглүүлэлт өөрчлөгдөх бүрт (холбоос, back/forward) дуудна */
export function onRouteChange(cb: () => void): () => void {
  window.addEventListener('popstate', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** Сайтын доторх <a href="/..."> холбоосыг хуудас ачаалахгүйгээр нээнэ (Ctrl/⌘+click шинэ tab-д хэвээр). */
export function interceptLinks(): () => void {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest('a');
    if (!a || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname) return; // ижил хуудасны anchor-ыг хөтөч өөрөө гүйлгэнэ
    e.preventDefault();
    navigate(url.href);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
