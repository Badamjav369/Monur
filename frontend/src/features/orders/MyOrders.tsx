import { useEffect, useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { request } from '@/shared/api';
import { getToken } from '@/features/auth';
import { OrderCard } from './OrderCard';
import type { Order } from './types';

/** Үйлчлүүлэгчийн захиалгын түүх (профайл дээр): шинэ нь эхэнд, төлөвтэй */
export function MyOrders() {
  const { t } = usePrefs();
  const m = t.profile.orders;
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    request<{ orders: Order[] }>('/api/me/orders', { token: getToken() }).then((r) => setOrders(r.orders), () => setFailed(true));
  }, []);

  return (
    <section className="my-orders">
      <h2 className="panel__title">{m.title}</h2>
      {failed ? <p className="admin__note">{t.admin.orders.failed}</p>
        : !orders ? <p className="admin__note">{t.admin.orders.loading}</p>
        : orders.length === 0 ? <div className="glass group empty"><p>{m.empty}</p></div>
        : (
          <ul className="plain admin__orders">
            {orders.map((o, i) => (
              <OrderCard key={o.id} order={o} title={`${m.number} ${orders.length - i}`} status={o.status === 'new' ? m.new : m.done} />
            ))}
          </ul>
        )}
    </section>
  );
}
