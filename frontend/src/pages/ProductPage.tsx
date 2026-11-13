import { ProductDetail } from '@/features/catalog';
import { useCart } from '@/features/cart';
import { RemoveProduct } from '@/features/admin';

/** Бүтээгдэхүүний хуудас: catalog-ийн дэлгэрэнгүйг cart-тай холбоно (админд устгах товч). `key` нь бараа солигдоход төлөвийг шинэчилнэ. */
export function ProductPage({ id }: { id: string }) {
  const { add } = useCart();
  return <ProductDetail key={id} id={id} onAdd={add} actions={<RemoveProduct id={id} />} />;
}
