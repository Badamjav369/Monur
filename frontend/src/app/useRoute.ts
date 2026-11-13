import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { interceptLinks, onRouteChange } from '@/shared/router';

export type AdminView = 'orders' | 'add' | 'edit' | 'categories';
export type Route = { page: 'home' } | { page: 'profile' } | { page: 'reset' } | { page: 'verify' } | { page: 'terms' } | { page: 'admin'; view: AdminView; id?: string } | { page: 'product'; id: string };

function read(): Route {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/profile') return { page: 'profile' };
  if (path === '/admin') return { page: 'admin', view: 'orders' };
  if (path === '/admin/add') return { page: 'admin', view: 'add' };
  if (path === '/admin/categories') return { page: 'admin', view: 'categories' };
  const edit = path.match(/^\/admin\/edit\/([^/]+)$/);
  if (edit) return { page: 'admin', view: 'edit', id: decodeURIComponent(edit[1]) };
  if (path === '/reset') return { page: 'reset' };
  if (path === '/verify') return { page: 'verify' };
  if (path === '/terms') return { page: 'terms' };
  const m = path.match(/^\/product\/([^/]+)$/);
  if (m) return { page: 'product', id: decodeURIComponent(m[1]) };
  return { page: 'home' };
}

/**
 * Path чиглүүлэлт (/, /profile, /admin, /admin/add, /product/<id>) — shared/router. Хэш (#catalog, #top) нүүр хуудасны anchor хэвээр.
 * Нүүр хуудас устахгүй, зөвхөн нуугдана — буцаж ирэхэд шүүлтүүр, scroll-ийн байрлал хэвээр.
 */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(read);
  const current = useRef(route.page);
  const homeScroll = useRef(0);
  const popped = useRef(false); // true: браузерийн буцах/урагш — өмнөх scroll-ийг сэргээнэ

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const markPop = () => { popped.current = true; setTimeout(() => { popped.current = false; }, 100); };
    window.addEventListener('popstate', markPop); // onRouteChange-аас өмнө бүртгэгдэнэ
    const stopLinks = interceptLinks();
    const stopRoute = onRouteChange(() => {
      const next = read();
      // Нүүр дотор #якорь хооронд буцах/урагш → тухайн якорь руу (дээд хэсэг = #top эсвэл хоосон хэш)
      if (current.current === 'home' && next.page === 'home' && popped.current) {
        const id = decodeURIComponent(window.location.hash.slice(1));
        const el = id && id !== 'top' ? document.getElementById(id) : null;
        if (el) el.scrollIntoView(); else window.scrollTo(0, 0);
      }
      if (current.current === 'home' && next.page !== 'home') homeScroll.current = window.scrollY;
      current.current = next.page;
      setRoute(next);
    });
    return () => { stopLinks(); stopRoute(); window.removeEventListener('popstate', markPop); };
  }, []);

  const key = route.page === 'product' ? `product:${route.id}` : route.page === 'admin' ? `admin:${route.view}:${route.id ?? ''}` : route.page;
  const first = useRef(true);
  useLayoutEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = route.page === 'home' && id ? document.getElementById(id) : null;
    if (first.current) {
      first.current = false;
      if (target) requestAnimationFrame(() => target.scrollIntoView());
      return;
    }
    // Эхлээд refresh: ScrollTrigger refresh хийхдээ өмнөх (хуучин хуудасны) scroll байрлалыг сэргээдэг тул
    // scroll-ийг түүний ДАРАА тавина. Үгүй бол шинэ хуудас доод хэсгээс нээгдэнэ.
    ScrollTrigger.refresh();
    const back = popped.current;
    popped.current = false;
    // Буцах/урагш → өмнөх байрлал; холбоосоор орсон → #якорь эсвэл хуудасны дээд
    if (route.page !== 'home') window.scrollTo(0, 0);
    else if (back) window.scrollTo(0, homeScroll.current);
    else if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return route;
}
