import { useEffect } from 'react';
import { usePrefs } from '@/shared/prefs';
import { navigate, paths } from '@/shared/router';
import { usePageMeta } from '@/shared/seo';
import { AddProduct, Categories, OrdersTab } from '@/features/admin';
import { useAuth } from '@/features/auth';
import { catalogReady, customProducts, useCatalog } from '@/features/catalog';

/**
 * Админы хуудас: /admin — захиалга, /admin/add — бараа нэмэх, /admin/edit/<id> — бараа засах, /admin/categories — ангилал.
 * Админ биш бол нүүр хуудас руу (нэвтрээгүй бол нэвтрэх цонхтой). Эрхийг backend мөн шалгадаг.
 */
export function AdminPage({ view, id }: { view: 'orders' | 'add' | 'edit' | 'categories'; id?: string }) {
  const { t } = usePrefs();
  const { user, openLogin } = useAuth();
  useCatalog();
  const title = t.admin.tabs[view];
  usePageMeta({ title });
  const admin = user?.role === 'admin';

  useEffect(() => {
    if (admin) return;
    navigate(paths.home, { replace: true });
    if (!user) openLogin();
  }, [admin, user, openLogin]);

  if (!user || !admin) return null;
  const done = (pid: string) => navigate(paths.product(pid));
  const editing = view === 'edit' ? customProducts().find((p) => p.id === id) : undefined;

  return (
    <section className="page wrap">
      <h1 className="h2 admin__head">{title}</h1>
      {view === 'orders' && <div className="group glass panel" key={view}><OrdersTab /></div>}
      {view === 'categories' && <div className="group glass panel" key={view}><Categories /></div>}
      {view === 'add' && <div className="panel" key={view}><AddProduct onDone={done} /></div>}
      {view === 'edit' && (editing
        ? <div className="panel" key={editing.id}><AddProduct product={editing} onDone={done} /></div>
        : catalogReady() && <p className="admin__note">{t.admin.products.missing}</p>)}
    </section>
  );
}
