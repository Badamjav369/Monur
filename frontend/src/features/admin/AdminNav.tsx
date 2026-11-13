import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { GridIcon, OrdersIcon, PlusIcon } from '@/shared/ui';
import { useNewOrders } from './orderCount';

/** Header-ийн баруун талын бөөрөнхий товчнууд (зөвхөн админд): бараа нэмэх, ангилал, захиалга (шинэ захиалгын тоотой) */
export function AdminNav() {
  const { t } = usePrefs();
  const fresh = useNewOrders();
  return (
    <div className="nav__admin">
      <a className="glass nav__orb" href={paths.adminAdd} aria-label={t.admin.tabs.add} title={t.admin.tabs.add}><PlusIcon /></a>
      <a className="glass nav__orb" href={paths.adminCategories} aria-label={t.admin.tabs.categories} title={t.admin.tabs.categories}><GridIcon /></a>
      <a className="glass nav__orb" href={paths.admin} aria-label={t.admin.tabs.orders} title={t.admin.tabs.orders}>
        <OrdersIcon />
        {fresh > 0 && <span className="nav__count" key={fresh}>{fresh}</span>}
      </a>
    </div>
  );
}
