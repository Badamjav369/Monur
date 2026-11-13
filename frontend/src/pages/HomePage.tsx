import { Hero } from '@/sections/Hero';
import { Catalog } from '@/features/catalog';
import { CartSummary, useCart } from '@/features/cart';
import { Cta } from '@/sections/Cta';

/** Нүүр хуудас: section-уудын дараалал + feature-үүдийг хооронд нь холбох газар. */
export function HomePage() {
  const { add } = useCart();
  return (
    <>
      <Hero />
      <Catalog onAdd={add} />
      <Cta><CartSummary /></Cta>
    </>
  );
}
