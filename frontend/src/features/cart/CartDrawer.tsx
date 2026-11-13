import { useEffect, useRef, useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { IconButton, TrashIcon } from '@/shared/ui';
import { getColor, getProduct, useCatalog } from '@/features/catalog';
import { useCart } from './CartProvider';
import { Checkout, OrderSent } from './Checkout';
import { lineKey } from './types';

/** Баруун талаас гарч ирэх захиалгын жагсаалт. Esc эсвэл арын дэвсгэр дээр дарж хаана. */
export function CartDrawer() {
  const { t, l } = usePrefs();
  const { lines, count, open, closeCart, setQty, remove, clear } = useCart();
  useCatalog();
  const panel = useRef<HTMLElement>(null);
  const [sent, setSent] = useState(false);

  // Drawer хаагдсаны дараа "илгээгдлээ" төлөвийг цэвэрлэнэ (хаагдах хөдөлгөөн дуустал хүлээнэ)
  useEffect(() => {
    if (open || !sent) return;
    const id = setTimeout(() => setSent(false), 600);
    return () => clearTimeout(id);
  }, [open, sent]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeCart();
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, closeCart]);

  // Каталогоос устсан бүтээгдэхүүний мөрийг харуулахгүй
  const items = lines.flatMap((line) => {
    const product = getProduct(line.id);
    return product ? [{ line, product }] : [];
  });

  return (
    <div className="cart" data-open={open} inert={!open}>
      <div className="cart__scrim" onClick={closeCart} />
      <aside className="cart__panel glass" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.cart.title}>
        <header className="cart__head">
          <h2 className="cart__title">{t.cart.title}</h2>
          <IconButton onClick={closeCart} aria-label={t.cart.close}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </IconButton>
        </header>

        {sent ? (
          <OrderSent />
        ) : items.length === 0 ? (
          <p className="cart__empty">{t.cart.empty}</p>
        ) : (
          <>
            <ul className="plain cart__list">
              {items.map(({ line, product }) => (
                <li className="cart__item" key={lineKey(line)}>
                  <img src={product.img} width={480} height={480} alt="" loading="lazy" decoding="async" />
                  <div className="cart__info">
                    <span className="cart__name">{l(product.name)}</span>
                    {line.color && getColor(line.color) && (
                      <span className="cart__variant">
                        <i style={{ background: getColor(line.color)!.hex }} />{l(getColor(line.color)!.name)}
                      </span>
                    )}
                    <div className="qty">
                      <button type="button" onClick={() => setQty(lineKey(line), line.qty - 1)} aria-label={t.cart.decrease}>−</button>
                      <span>{line.qty}</span>
                      <button type="button" onClick={() => setQty(lineKey(line), line.qty + 1)} aria-label={t.cart.increase}>+</button>
                    </div>
                  </div>
                  <button type="button" className="cart__remove" onClick={() => remove(lineKey(line))} aria-label={t.cart.remove}>
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>

            <footer className="cart__foot">
              <span className="cart__total">
                {t.cart.total}<b>{count}</b>{t.catalog.items}
              </span>
              <button type="button" className="pill pill--sm pill--dashed cart__clear" onClick={clear}>
                <TrashIcon size={15} />{t.cart.clear}
              </button>
            </footer>

            <Checkout onSent={() => setSent(true)} />
          </>
        )}
      </aside>
    </div>
  );
}
