import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setBackdropPalette, type Palette } from '@/layout/Backdrop';

/**
 * Сайт даяарх хөдөлгөөн (data-атрибутаар холбогдоно):
 * - data-hero    → эхлэх үеийн гарч ирэлт
 * - data-reveal  → scroll хийхэд гарч ирэх
 * - data-pal     → section руу ороход дэвсгэрийн өнгө солигдох
 * - .btn         → хулганад зөөлөн татагдах
 */
export function useAppMotion() {
  useLayoutEffect(() => {
    if (document.documentElement.classList.contains('no-motion')) return;

    const ctx = gsap.context(() => {
      gsap.from('.nav', { y: -30, opacity: 0, duration: 0.9, ease: 'power3.out' });
      gsap.from('[data-hero]', { y: 28, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.1 });

      document.querySelectorAll<HTMLElement>('[data-pal]').forEach((s) => {
        const set = () => setBackdropPalette(s.dataset.pal as Palette);
        ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onEnter: set, onEnterBack: set });
      });

      ScrollTrigger.batch('[data-reveal]', {
        start: 'top 90%',
        once: true,
        onEnter: (els) =>
          gsap.fromTo(els, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.1 }),
      });
    });

    // .btn-д хулганад татагдах эффект: document дээр delegation хийсэн тул дараа нь render хийгдсэн товч ч адил ажиллана
    const pull = new WeakMap<HTMLElement, [(v: number) => void, (v: number) => void]>();
    let current: HTMLElement | null = null;
    const release = (b: HTMLElement) => pull.get(b)?.forEach((to) => to(0));
    const onMove = (e: PointerEvent) => {
      const b = (e.target as Element).closest<HTMLElement>('.btn:not(.btn--still)');
      if (current && current !== b) release(current);
      current = b;
      if (!b) return;
      if (!pull.has(b)) {
        pull.set(b, [gsap.quickTo(b, 'x', { duration: 0.9, ease: 'power3.out' }), gsap.quickTo(b, 'y', { duration: 0.9, ease: 'power3.out' })]);
      }
      const r = b.getBoundingClientRect();
      const [mx, my] = pull.get(b)!;
      mx((e.clientX - r.left - r.width / 2) * 0.18);
      my((e.clientY - r.top - r.height / 2) * 0.25);
    };
    const onLeave = () => { if (current) release(current); current = null; };
    document.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      ctx.revert();
    };
  }, []);
}
