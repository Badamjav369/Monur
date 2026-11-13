import { useEffect } from 'react';
import { usePrefs } from '@/shared/prefs';
import { CheckIcon } from '@/shared/ui';
import { getColor, getProduct } from '@/features/catalog';
import { useCart } from './CartProvider';

const SHOW_MS = 3200;

/** Сагсанд бараа нэмэгдэх бүрт header-ийн доор гарах богино мэдэгдэл (дахин дахин дарахаас сэргийлнэ) */
export function AddedToast() {
  const { t, l } = usePrefs();
  const { added, dismissAdded, openCart } = useCart();

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(dismissAdded, SHOW_MS);
    return () => clearTimeout(timer);
  }, [added, dismissAdded]);

  const product = added && getProduct(added.id);
  if (!added || !product) return null;
  const color = added.color ? getColor(added.color) : undefined;

  return (
    <div className="glass added" role="status" key={added.n}>
      <img src={product.img} width={480} height={480} alt="" />
      <div className="added__text">
        <b><CheckIcon size={15} />{t.cart.addedTitle}</b>
        <span>{l(product.name)}{color && ` · ${l(color.name)}`}</span>
      </div>
      <button type="button" className="pill pill--sm pill--filled" onClick={openCart}>{t.cart.go}</button>
    </div>
  );
}
