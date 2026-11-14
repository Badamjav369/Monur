/**
 * Каталогийн өгөгдөлд хандах цорын ганц цэг. Ангилал, бараа бүгд backend-ээс (custom.ts).
 * Админы оруулсан текст монголоор, англи хувилбар нь заавал биш (хоосон бол монголоор харагдана).
 */
import { COLORS } from './data/options';
import { catalogVersion, customCategories, customColor, customProducts, productDiagram, productImage, type CustomProduct } from './custom';
import type { Category, Color, Product, ProductDetails } from './types';

const bi = (mn: string, en?: string) => ({ mn, en: en || mn });
const toColor = (c?: { id: string; name: string; hex: string }): Color | undefined => (c ? { id: c.id, name: bi(c.name, customColorEn(c.id)), hex: c.hex } : undefined);
const toProduct = (c: CustomProduct): Product => ({ id: c.id, name: bi(c.name, c.en?.name), img: productImage(c.id, 0, c.updatedAt) });

/** Өнгөний англи нэр: тэр өнгөтэй эхний барааны англи нэр */
function customColorEn(id: string): string | undefined {
  for (const p of customProducts()) {
    const i = p.colors.findIndex((c) => c.id === id);
    if (i >= 0 && p.en?.colors[i]) return p.en.colors[i];
  }
  return undefined;
}

let mergedAt = -1;
let merged: Category[] = [];

/** Ангилал (админы тогтоосон дарааллаар) бүр өөрийн бараатай. Каталог өөрчлөгдөөгүй бол ижил массивыг буцаана. */
export function getCategories(): Category[] {
  if (mergedAt !== catalogVersion()) {
    const products = customProducts();
    merged = customCategories().map((c) => ({ id: c.id, name: bi(c.name, c.nameEn), products: products.filter((p) => p.category === c.id).map(toProduct) }));
    mergedAt = catalogVersion();
  }
  return merged;
}

export const getProduct = (id: string): Product | undefined =>
  getCategories().flatMap((c) => c.products).find((p) => p.id === id);

export const getCategoryOf = (productId: string): Category | undefined =>
  getCategories().find((c) => c.products.some((p) => p.id === productId));

/** Сүүлд нэмэгдсэн бараа (нүүрний hero) */
export const latestProducts = (n: number): Product[] =>
  [...customProducts()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n).map(toProduct);

const cache = new WeakMap<CustomProduct, ProductDetails>();

/** Бүтээгдэхүүний дэлгэрэнгүй (үнэ, жин, материал, үнэлгээний товч ...) */
export function getDetails(productId: string): ProductDetails | undefined {
  const c = customProducts().find((p) => p.id === productId);
  if (!c) return undefined;
  let d = cache.get(c);
  if (!d) {
    d = {
      price: c.price,
      oldPrice: c.oldPrice,
      summary: bi(c.summary, c.en?.summary),
      description: bi(c.description, c.en?.description),
      highlights: c.highlights.map((t, i) => bi(t, c.en?.highlights[i])),
      care: c.care.map((t, i) => bi(t, c.en?.care[i])),
      colors: c.colors.map((x) => x.id),
      weight: c.weight,
      materials: c.materials.map((m, i) => ({ label: bi(m.label, c.en?.materials[i]?.label), value: bi(m.value, c.en?.materials[i]?.value) })),
      lead: c.lead,
      rating: c.rating,
      images: [productImage(c.id, 0, c.updatedAt), ...Array.from({ length: c.photos }, (_, i) => productImage(c.id, i + 1, c.updatedAt))],
      diagram: c.diagram ? productDiagram(c.id, c.updatedAt) : undefined,
    };
    cache.set(c, d);
  }
  return d;
}

export const getColor = (id: string): Color | undefined => COLORS[id] ?? toColor(customColor(id));
export const getColors = (): Color[] => Object.values(COLORS);
