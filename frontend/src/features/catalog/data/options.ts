import type { Color } from '../types';

const c = (id: string, mn: string, en: string, hex: string): Color => ({ id, name: { mn, en }, hex });

/** TODO(content): бодит өнгөний сонголтоор солино. hex нь зөвхөн swatch харуулахад. */
export const COLORS: Record<string, Color> = Object.fromEntries(
  [
    c('oat', 'Шаргал цагаан', 'Oat', '#E4D9C5'),
    c('sand', 'Элсэн', 'Sand', '#C9B08F'),
    c('terracotta', 'Терракота', 'Terracotta', '#B8603E'),
    c('sage', 'Ногоон', 'Sage', '#8A9A7B'),
    c('graphite', 'Хар саарал', 'Graphite', '#4A4743'),
    c('oak', 'Цайвар царс', 'Light oak', '#C8A576'),
    c('walnut', 'Хүрэн мод', 'Walnut', '#5C3D2A'),
    c('white', 'Цагаан', 'White', '#F2EFE9'),
    c('black', 'Хар', 'Black', '#1F1D1B'),
    c('brass', 'Гууль', 'Brass', '#B59A57'),
  ].map((x) => [x.id, x]),
);
