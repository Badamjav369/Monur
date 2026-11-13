/**
 * Дэвсгэрийн өнгөний төлөв: горим (light/dark) × section (Palette).
 * React-аас гадуур байгаа нь canvas frame бүрт re-render хийлгэхгүйн тулд.
 */
import { gsap } from 'gsap';
import type { Theme } from '@/shared/prefs';

/** Section бүрийн data-pal утга. Шинэ section нэмбэл энд болон PAL-д нэмнэ. */
export type Palette = 'hero' | 'catalog' | 'cta';

type Pal = { base: string; orbs: string[]; spot: string; orbA: number; spotA: number; mid: number };

// Зөөлөн өнгөт толбонууд (orbs) + курсорын доорх гэрэл. Хоёр горимд ижил бүтэц, өнгө л өөр.
const PAL: Record<Theme, Record<Palette, Pal>> = {
  light: {
    hero: { base: '#F7F0E6', orbs: ['#EC9A70', '#F6C7A2', '#DDBFA5', '#C9D6DA'], spot: '#FFF8EE', orbA: 0.62, spotA: 0.6, mid: 0.45 },
    catalog: { base: '#F7F1E8', orbs: ['#EC9A70', '#F6C7A2', '#DDBFA5', '#C9D6DA'], spot: '#FFF8EE', orbA: 0.42, spotA: 0.5, mid: 0.45 },
    cta: { base: '#F7EEE2', orbs: ['#E88A5C', '#F2B48C', '#D9B398', '#D6CFC8'], spot: '#FFF8EE', orbA: 0.7, spotA: 0.6, mid: 0.45 },
  },
  dark: {
    hero: { base: '#0B0A09', orbs: ['#FF8A2E', '#FF7A24', '#F0A05A', '#5F7CA6'], spot: '#FFC08A', orbA: 0.4, spotA: 0.09, mid: 0.08 },
    catalog: { base: '#0A0908', orbs: ['#FF8A2E', '#FF7A24', '#F0A05A', '#5F7CA6'], spot: '#FFC08A', orbA: 0.28, spotA: 0.07, mid: 0.08 },
    cta: { base: '#0C0A09', orbs: ['#FF9033', '#FF8029', '#F4A860', '#6884AE'], spot: '#FFC08A', orbA: 0.44, spotA: 0.09, mid: 0.08 },
  },
};

const rgb = (h: string): number[] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
// base(3) + 4 orb × 3 + spot(3) + orbA + spotA + mid = 21
const flat = (p: Pal): number[] => [...rgb(p.base), ...p.orbs.flatMap(rgb), ...rgb(p.spot), p.orbA, p.spotA, p.mid];

let theme: Theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let name: Palette = 'hero';
/** Одоогийн (tween хийгдэж буй) утгууд — Backdrop.tsx frame бүрт уншина */
export const cur = flat(PAL[theme][name]);
let tween: gsap.core.Tween | null = null;

function tweenTo(instant = false) {
  const from = cur.slice();
  const to = flat(PAL[theme][name]);
  tween?.kill();
  if (instant) {
    to.forEach((v, i) => (cur[i] = v));
    return;
  }
  const o = { k: 0 };
  tween = gsap.to(o, {
    k: 1,
    duration: 1.1,
    ease: 'power2.out',
    onUpdate: () => to.forEach((v, i) => (cur[i] = from[i] + (v - from[i]) * o.k)),
  });
}

export function setBackdropPalette(n: Palette) {
  name = n;
  tweenTo();
}

let first = true;
export function setBackdropTheme(t: Theme) {
  theme = t;
  tweenTo(first);
  first = false;
}
