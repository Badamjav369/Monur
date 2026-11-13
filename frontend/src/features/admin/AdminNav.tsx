import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { GridIcon, OrdersIcon, PlusIcon } from '@/shared/ui';
import { useNewOrders } from './orderCount';

/**
 * Админы холбоосууд: бараа нэмэх, ангилал, захиалга (шинэ захиалгын тоотой).
 * orbs — өргөн дэлгэцэд header-ийн баруун талын бөөрөнхий товчнууд; menu — нарийн дэлгэцийн цэсний мөрүүд.
 */
export function AdminNav({ variant = 'orbs' }: { variant?: 'orbs' | 'menu' }) {
  const { t } = usePrefs();
  const fresh = useNewOrders();
  const links = [
    { href: paths.adminAdd, label: t.admin.tabs.add, icon: <PlusIcon size={18} />, count: 0 },
    { href: paths.adminCategories, label: t.admin.tabs.categories, icon: <GridIcon size={18} />, count: 0 },
    { href: paths.admin, label: t.admin.tabs.orders, icon: <OrdersIcon size={18} />, count: fresh },
  ];

  if (variant === 'menu') {
    return (
      <div className="nav__group">
        {links.map((l) => (
          <a key={l.href} className="select__opt" href={l.href}>
            <span className="nav__opt">{l.icon}{l.label}</span>
            {l.count > 0 && <span className="feedback__count">{l.count}</span>}
          </a>
        ))}
      </div>
    );
  }
  return (
    <div className="nav__admin">
      {links.map((l) => (
        <a key={l.href} className="glass nav__orb" href={l.href} aria-label={l.label} title={l.label}>
          {l.icon}
          {l.count > 0 && <span className="nav__count" key={l.count}>{l.count}</span>}
        </a>
      ))}
    </div>
  );
}

/** Цэсний товч дээрх шинэ захиалгын тоо */
export function NewOrdersBadge() {
  const fresh = useNewOrders();
  return fresh > 0 ? <span className="nav__count" key={fresh}>{fresh}</span> : null;
}
