import { useEffect } from 'react';
import { SITE } from '@/shared/config';

function setMeta(selector: string, attr: 'content' | 'href', value: string) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

/**
 * Хуудас бүрийн гарчиг, тайлбар, canonical, og:* -ийг шинэчилнэ (index.html дахь tag-уудыг ашиглана).
 * `title` өгөхгүй бол сайтын үндсэн гарчиг.
 */
export function usePageMeta({ title, description, image }: { title?: string; description?: string; image?: string }) {
  useEffect(() => {
    document.title = title ? `${title} — ${SITE.name}` : DEFAULTS.title;
    setMeta('meta[property="og:title"]', 'content', document.title);
    const desc = description ?? DEFAULTS.description;
    setMeta('meta[name="description"]', 'content', desc);
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:image"]', 'content', new URL(image ?? DEFAULTS.image, window.location.origin).href);
    setMeta('link[rel="canonical"]', 'href', window.location.origin + window.location.pathname);
  }, [title, description, image]);
}

/** index.html дахь анхны утгууд (нүүр хуудас) */
const DEFAULTS = (() => {
  const get = (sel: string, attr: string) => document.head.querySelector(sel)?.getAttribute(attr) ?? '';
  return {
    title: document.title,
    description: get('meta[name="description"]', 'content'),
    image: get('meta[property="og:image"]', 'content'),
  };
})();
