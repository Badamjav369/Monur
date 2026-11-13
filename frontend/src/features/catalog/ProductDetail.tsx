import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { usePrefs } from '@/shared/prefs';
import { goBack, paths } from '@/shared/router';
import { usePageMeta } from '@/shared/seo';
import { ArrowIcon, Button, CartIcon, CheckIcon } from '@/shared/ui';
import { getCategoryOf, getColor, getDetails, getProduct } from './api';
import { catalogReady, useCatalog } from './custom';
import { formatPrice } from './format';
import { ProductCard } from './ProductCard';
import { Gallery } from './product/Gallery';
import { Rail } from './product/Rail';
import { Reviews } from './product/Reviews';
import { useReviews } from './product/useReviews';
import { About, Policy, Specs } from './product/Sections';
import { Stars } from './product/Stars';

const MAX_QTY = 20;
type Tab = 'about' | 'specs' | 'policy' | 'reviews';
const TABS: Tab[] = ['about', 'specs', 'policy', 'reviews'];

/**
 * Нэг бүтээгдэхүүний хуудас: зургийн цуглуулга, үнэ, өнгө, тоо, захиалгад нэмэх,
 * доор нь тодорхойлолт / хэмжээ, материал / хүргэлт, баталгаа / үнэлгээ, түгээмэл асуулт.
 * Төлөвийг (өнгө, тоо, tab) шинэчлэхийн тулд дуудагч `key={id}` өгнө.
 */
export function ProductDetail({ id, onAdd, actions }: { id: string; onAdd: (id: string, opts: { color: string; qty: number }) => void; /** Нэмэлт товч (админы устгах г.м.) */ actions?: ReactNode }) {
  const { t, l } = usePrefs();
  useCatalog();
  const product = getProduct(id);
  const category = getCategoryOf(id);
  const details = getDetails(id);
  const reviews = useReviews(id);
  const rating = reviews.data?.rating ?? details?.rating ?? { average: 0, count: 0 };

  const [color, setColor] = useState(details?.colors[0] ?? '');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [tab, setTab] = useState<Tab>('about');
  const tabs = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  usePageMeta({ title: product ? l(product.name) : t.product.notFound, description: details && l(details.summary), image: product?.img });

  const back = (
    <button type="button" className="pill pill--filled back" onClick={() => goBack(paths.section('catalog'))}>
      <ArrowIcon size={16} weight={2.2} />{t.product.back}
    </button>
  );

  // Админы нэмсэн бараа backend-ээс ачаалагдаж дуустал "олдсонгүй" гэж харуулахгүй
  if (!product && !catalogReady()) return <section className="page wrap" />;
  if (!product || !category || !details) {
    return (
      <section className="page wrap">
        {back}
        <p className="product__missing">{t.product.notFound}</p>
      </section>
    );
  }

  const related = category.products.filter((p) => p.id !== id);
  const discount = details.oldPrice ? Math.round((1 - details.price / details.oldPrice) * 100) : 0;
  const picked = getColor(color);

  const add = () => {
    onAdd(id, { color, qty });
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1800);
  };

  // Tab-уудын хооронд ←/→, Home/End товчоор шилжинэ (WAI-ARIA tabs)
  const onTabKey = (e: KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = TABS[(next + TABS.length) % TABS.length];
    setTab(k);
    document.getElementById(`tab-${k}`)?.focus();
  };

  const openReviews = () => {
    setTab('reviews');
    requestAnimationFrame(() => tabs.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <section className="page wrap">
      <div className="product__top">{back}{actions}</div>

      <div className="product__main">
        <Gallery src={product.img} alt={l(product.name)} images={details.images} />

        <div className="product__info">
          <span className="product__cat">{l(category.name)}</span>
          <h1 className="product__name">{l(product.name)}</h1>

          {rating.count > 0 && (
            <button type="button" className="product__rating" onClick={openReviews}>
              <Stars value={rating.average} />
              <b>{rating.average.toFixed(1)}</b>
              <span>({rating.count} {t.product.ratings})</span>
            </button>
          )}

          <div className="product__prices">
            <span className="product__price">{formatPrice(details.price)}</span>
            {details.oldPrice && <s className="product__old">{formatPrice(details.oldPrice)}</s>}
            {discount > 0 && <span className="brand product__badge">−{discount}%</span>}
          </div>

          <p className="product__summary">{l(details.summary)}</p>

          <div className="product__option">
            <span className="product__label">{t.product.color}<b>{picked ? l(picked.name) : ''}</b></span>
            <div className="swatches" role="group" aria-label={t.product.color}>
              {details.colors.map((cid) => {
                const c = getColor(cid);
                return c && (
                  <button
                    key={cid}
                    type="button"
                    className={cid === color ? 'on' : ''}
                    style={{ '--swatch': c.hex } as CSSProperties}
                    aria-label={l(c.name)}
                    aria-pressed={cid === color}
                    title={l(c.name)}
                    onClick={() => setColor(cid)}
                  />
                );
              })}
            </div>
          </div>

          <div className="product__buy">
            <div className="qty" role="group" aria-label={t.product.qty}>
              <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label={t.cart.decrease}>−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((n) => Math.min(MAX_QTY, n + 1))} aria-label={t.cart.increase}>+</button>
            </div>
            <Button className="product__add" icon={added ? <CheckIcon size={19} /> : <CartIcon size={19} weight={2.2} />} onClick={add}>
              {added ? t.product.added : t.product.add}
            </Button>
          </div>

          <p className="product__lead">{t.product.lead(details.lead.min, details.lead.max)}</p>
        </div>
      </div>

      <div className="product__tabs" ref={tabs}>
        <div className="tabs" role="tablist" aria-label={l(product.name)} onKeyDown={onTabKey}>
          {TABS.map((k) => (
            <button
              key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={tab === k} aria-controls={tab === k ? `panel-${k}` : undefined} tabIndex={tab === k ? 0 : -1}
              className={tab === k ? 'tab on' : 'tab'} onClick={() => setTab(k)}
            >
              {t.product.tabs[k]}{k === 'reviews' && <em>{rating.count}</em>}
            </button>
          ))}
        </div>
        <div className="group glass panel" role="tabpanel" key={tab} id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
          {tab === 'about' && <About details={details} />}
          {tab === 'specs' && <Specs details={details} />}
          {tab === 'policy' && <Policy />}
          {tab === 'reviews' && reviews.data && <Reviews data={reviews.data} onSave={reviews.save} onRemove={reviews.remove} onModerate={reviews.moderate} />}
        </div>
      </div>

      {related.length > 0 && (
        <Rail className="product__related" title={t.product.related} count={related.length}>
          {related.map((p, n) => <ProductCard key={p.id} product={p} onAdd={(pid) => onAdd(pid, { color: getDetails(pid)?.colors[0] ?? '', qty: 1 })} delay={Math.min(n, 6)} />)}
        </Rail>
      )}
    </section>
  );
}
