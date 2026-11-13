import { usePrefs } from '@/shared/prefs';
import { Button, CartIcon } from '@/shared/ui';
import { getProduct, useCatalog } from '@/features/catalog';
import { useCart } from './CartProvider';

const STACK = 4; // зураг хэдийг давхарлан үзүүлэх

/**
 * Хуудасны төгсгөлд сагсны товч харагдац: сонгосон барааны зургууд + "Сагс руу очих".
 * Захиалга сагсаар дамжин илгээгддэг тул энэ нь form биш, сагс руу орох хаалга. Сагс хоосон бол бараа сонгохыг санал болгоно.
 */
export function CartSummary() {
  const { t } = usePrefs();
  useCatalog();
  const { lines, count, openCart } = useCart();
  // Нэг бүтээгдэхүүний өөр өнцгийн мөрүүд давхар харагдахгүй
  const products = [...new Set(lines.map((line) => line.id))].flatMap((id) => {
    const p = getProduct(id);
    return p ? [p] : [];
  });

  if (count === 0) {
    return (
      <div className="summary summary--empty">
        <div className="summary__info">
          <div className="summary__stack" aria-hidden="true">
            {Array.from({ length: STACK }, (_, i) => <span className="summary__slot" key={i} />)}
          </div>
          <p className="summary__text">{t.cart.empty}</p>
        </div>
        <Button href="#catalog">{t.cart.pick}</Button>
      </div>
    );
  }

  return (
    <div className="summary">
      <div className="summary__info">
        <div className="summary__stack">
          {products.slice(0, STACK).map((p) => <img key={p.id} src={p.img} width={480} height={480} alt="" decoding="async" />)}
          {products.length > STACK && <span className="summary__more">+{products.length - STACK}</span>}
        </div>
        <p className="summary__text"><b>{count}</b> {t.catalog.items}</p>
      </div>
      <Button onClick={openCart} icon={<CartIcon size={19} weight={2.2} />}>{t.cart.go}</Button>
    </div>
  );
}
