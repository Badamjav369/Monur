import { useEffect, useRef } from 'react';
import { usePrefs } from '@/shared/prefs';
import { cur, setBackdropTheme } from './palette';

// x, y: байрлал; r: радиус; sx, sy: хөвөх хурд; k: курсорт хариу өгөх хэмжээ
const ORBS = [
  { x: 0.18, y: 0.22, r: 0.55, sx: 0.07, sy: 0.055, ph: 0.0, k: 0.35 },
  { x: 0.82, y: 0.3, r: 0.5, sx: 0.06, sy: 0.075, ph: 2.1, k: -0.08 },
  { x: 0.55, y: 0.85, r: 0.6, sx: 0.05, sy: 0.06, ph: 4.2, k: 0.1 },
  { x: 0.92, y: 0.85, r: 0.42, sx: 0.08, sy: 0.05, ph: 5.3, k: -0.14 },
];

const col = (o: number) => `${Math.round(cur[o] * 255)},${Math.round(cur[o + 1] * 255)},${Math.round(cur[o + 2] * 255)}`;

/** Бүтэн дэлгэцийн зөөлөн өнгөт толбо + курсорын гэрэл. */
export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { theme } = usePrefs();

  useEffect(() => setBackdropTheme(theme), [theme]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tgt = { x: 0.5, y: 0.4 };
    const head = { x: 0.5, y: 0.4 }; // толбонд нөлөөлөх удаан
    const spot = { x: 0.5, y: 0.4 }; // гэрэл арай хурдан
    const resize = () => {
      canvas.width = Math.max(320, Math.ceil(innerWidth / 2));
      canvas.height = Math.max(180, Math.ceil(innerHeight / 2));
    };
    const move = (e: PointerEvent) => {
      tgt.x = e.clientX / innerWidth;
      tgt.y = e.clientY / innerHeight;
    };
    resize();
    addEventListener('resize', resize);
    if (!still) addEventListener('pointermove', move, { passive: true });

    let raf = 0;
    let t = 0;
    let prev = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      if (!still) t += dt;
      const a = 1 - Math.exp(-dt * 1.6);
      const b = 1 - Math.exp(-dt * 6);
      head.x += (tgt.x - head.x) * a;
      head.y += (tgt.y - head.y) * a;
      spot.x += (tgt.x - spot.x) * b;
      spot.y += (tgt.y - spot.y) * b;

      const w = canvas.width;
      const h = canvas.height;
      const m = Math.max(w, h);
      ctx.fillStyle = `rgb(${col(0)})`;
      ctx.fillRect(0, 0, w, h);

      ORBS.forEach((p, i) => {
        const x = (p.x + 0.1 * Math.sin(t * p.sx + p.ph) + (head.x - 0.5) * p.k) * w;
        const y = (p.y + 0.08 * Math.cos(t * p.sy + p.ph * 1.3) + (head.y - 0.5) * p.k * 0.8) * h;
        const r = m * p.r * (1 + 0.06 * Math.sin(t * 0.12 + p.ph * 2));
        const c = col(3 + i * 3);
        const al = cur[18];
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${c},${al})`);
        g.addColorStop(0.5, `rgba(${c},${al * cur[20]})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });

      const sr = m * 0.17;
      const sg = ctx.createRadialGradient(spot.x * w, spot.y * h, 0, spot.x * w, spot.y * h, sr);
      const sc = col(15);
      sg.addColorStop(0, `rgba(${sc},${cur[19]})`);
      sg.addColorStop(1, `rgba(${sc},0)`);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', move);
    };
  }, []);

  return <canvas ref={ref} className="backdrop" aria-hidden="true" />;
}
