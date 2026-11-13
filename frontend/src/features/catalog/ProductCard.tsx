import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ChairIcon, CheckIcon } from '@/shared/ui';
import { paths } from '@/shared/router';
import { getDetails } from './api';
import { formatPrice } from './format';
import type { Product } from './types';

/** onAdd өгөгдсөн үед "Захиалах +" товч гарна (холболтыг pages давхарга хийнэ). */
export function ProductCard({ product, onAdd, delay = 0 }: { product: Product; onAdd?: (id: string) => void; /** гарч ирэх хөдөлгөөний дараалал (0,1,2 ...) */ delay?: number }) {
  const { t, l } = usePrefs();
  const details = getDetails(product.id);
  const price = details?.price;
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const add = () => {
    onAdd?.(product.id);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1800);
  };
  return (
    <article className="tile card" id={`p-${product.id}`} style={{ '--i': delay } as CSSProperties}>
      <div className="card__img">
        <a className="card__link" href={paths.product(product.id)} tabIndex={-1} aria-hidden="true">
          <img src={product.img} width={480} height={480} alt="" loading="lazy" decoding="async" />
        </a>
        {details && details.rating.count > 0 && (
          <span className="glass card__rating" title={`${details.rating.average.toFixed(1)} / 5`}>
            <ChairIcon size={15} />{details.rating.average.toFixed(1)}
          </span>
        )}
        {onAdd && (
          <button type="button" className={added ? 'brand card__add is-added' : 'brand card__add'} onClick={add}>
            {added ? t.product.added : t.catalog.order}<b>{added ? <CheckIcon size={13} /> : '+'}</b>
          </button>
        )}
      </div>
      <div className="card__meta">
        <h4 className="card__name"><a href={paths.product(product.id)}>{l(product.name)}</a></h4>
        <span className="card__price">{price !== undefined && formatPrice(price)}</span>
      </div>
    </article>
  );
}
