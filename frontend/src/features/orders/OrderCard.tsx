import type { ReactNode } from 'react';
import { usePrefs } from '@/shared/prefs';
import { formatPrice, getColor, getProduct, useCatalog } from '@/features/catalog';
import type { Order } from './types';

/**
 * Нэг захиалга: огноо, төлөв, бараа бүр (зураг, нэр, өнгө, үнэ), нийт дүн.
 * Админд (`customer`) үйлчлүүлэгчийн холбоо барих мэдээлэл ба `action` товч; үйлчлүүлэгчид зөвхөн өөрийн захиалга.
 */
export function OrderCard({ order: o, title, status, customer = false, action }: { order: Order; title: string; status: string; customer?: boolean; action?: ReactNode }) {
  const { t, l, lang } = usePrefs();
  useCatalog();
  const when = new Date(o.createdAt).toLocaleString(lang === 'mn' ? 'mn-MN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <li className="tile order-card">
      <header className="order-card__head">
        <b>{title}</b>
        <time>{when}</time>
        <span className={o.status === 'new' ? 'status is-new' : 'status'}>{status}</span>
      </header>

      {customer && (
        <p className="order-card__contact">
          {o.customer.phone && <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a>}
          {o.customer.email && <a href={`mailto:${o.customer.email}`}>{o.customer.email}</a>}
          {o.customer.address && <span>{o.customer.address}</span>}
        </p>
      )}

      <ul className="plain order-card__lines">
        {o.lines.map((line, i) => {
          const color = line.color ? getColor(line.color) : undefined;
          const product = getProduct(line.id);
          return (
            <li className="cart__item" key={`${line.id}-${i}`}>
              {product ? <img src={product.img} width={480} height={480} alt="" loading="lazy" decoding="async" /> : <span className="order-card__noimg" aria-hidden="true" />}
              <div className="cart__info">
                {product ? <a className="cart__name" href={`/product/${encodeURIComponent(line.id)}`}>{line.name}</a> : <span className="cart__name">{line.name}</span>}
                {color && <span className="cart__variant"><i style={{ background: color.hex }} />{l(color.name)}</span>}
              </div>
              <div className="order-card__price">
                <b>{formatPrice(line.price * line.qty)}</b>
                {line.qty > 1 && <span>{line.qty} × {formatPrice(line.price)}</span>}
              </div>
            </li>
          );
        })}
      </ul>

      <footer className="order-card__foot">
        <span>{t.admin.orders.total}: <b>{formatPrice(o.total)}</b></span>
        {action}
      </footer>
    </li>
  );
}
