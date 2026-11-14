export type { Order, OrderLine, OrderStatus } from '@/features/orders';

/** Сонгосон өнгө (суурь палитр эсвэл админы нэмсэн) */
export type ColorPick = { id: string; name: string; hex: string };
export type Pair = { label: string; value: string };

/** Англи хувилбар (формд). highlights/care/materials нь монгол мөрүүдтэйгээ индексээр таарна; өнгө id-аар */
export type EnForm = { name: string; summary: string; description: string; highlights: string[]; care: string[]; materials: Pair[]; colors: Record<string, string> };

/** Бараа нэмэх формын утга (тоонууд текстээр — backend шалгана) */
export type ProductForm = {
  name: string;
  category: string;
  price: string;
  oldPrice: string;
  summary: string;
  description: string;
  highlights: string[];
  care: string[];
  materials: Pair[];
  /** кг, заавал биш */
  weight: string;
  leadMin: string;
  leadMax: string;
  colors: ColorPick[];
  /** Хувиргасан зургууд (data URL): эхнийх нь үндсэн зураг */
  photos: string[];
  /** Хэмжээний зураг (data URL), заавал биш */
  diagram: string;
  en: EnForm;
};

export type ProductFormErrors = Partial<Record<
  'name' | 'nameEn' | 'category' | 'price' | 'oldPrice' | 'summary' | 'description' | 'highlights' | 'care' | 'materials' | 'weight' | 'lead' | 'colors' | 'image' | 'photos' | 'diagram',
  string
>>;
