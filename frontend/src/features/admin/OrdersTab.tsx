import { useCallback, useEffect, useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { getToken } from '@/features/auth';
import { OrderCard } from '@/features/orders';
import { adminApi } from './api';
import { setNewOrders } from './orderCount';
import type { Order } from './types';

/** Ирсэн бүх захиалга (шинэ нь эхэнд). Борлуулагч үйлчлүүлэгчтэй холбогдсоны дараа "Дууссан" гэж тэмдэглэнэ. */
export function OrdersTab() {
  const { t } = usePrefs();
  const a = t.admin.orders;
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { orders: list } = await adminApi.orders(getToken());
      setOrders(list);
      setNewOrders(list.filter((o) => o.status === 'new').length);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const toggle = async (order: Order) => {
    try {
      const { order: saved } = await adminApi.setStatus(getToken(), order.id, order.status === 'new' ? 'done' : 'new');
      const next = (orders ?? []).map((o) => (o.id === saved.id ? saved : o));
      setOrders(next);
      setNewOrders(next.filter((o) => o.status === 'new').length);
    } catch {
      setFailed(true);
    }
  };

  if (failed) return <div className="empty"><p>{a.failed}</p><button type="button" className="pill" onClick={() => void load()}>{a.refresh}</button></div>;
  if (!orders) return <p className="admin__note">{a.loading}</p>;
  if (orders.length === 0) return <div className="empty"><p>{a.empty}</p></div>;

  return (
    <ul className="plain admin__orders">
      {orders.map((o) => (
        <OrderCard
          key={o.id} order={o} title={o.customer.name} status={o.status === 'new' ? a.new : a.done} customer
          action={<button type="button" className="pill pill--sm pill--dashed" onClick={() => void toggle(o)}>{o.status === 'new' ? a.markDone : a.reopen}</button>}
        />
      ))}
    </ul>
  );
}
