import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { usePrefs } from '@/shared/prefs';
import { Button, Chip } from '@/shared/ui';
import { getCategoryOf, latestProducts, useCatalog } from '@/features/catalog';

/** Hero-д ээлжлэн харагдах: сүүлд нэмэгдсэн бараанууд */
const SLIDES = 6;
const INTERVAL = 5600; // нэг зураг хэдэн мс харагдах

/** Гэрэлд хөвөх тоосонцор: байрлал, хурд, хоцролт нь тогтмол (render бүрт санамсаргүй болохгүй) */
const DUST = Array.from({ length: 16 }, (_, i) => ({
  '--x': `${(i * 37 + 9) % 94}%`,
  '--s': `${2 + (i % 3)}px`,
  '--d': `${9 + ((i * 5) % 7)}s`,
  '--delay': `${-((i * 3) % 13)}s`,
  '--dx': `${((i % 5) - 2) * 10}px`,
})) as CSSProperties[];

export function Hero() {
  const stage = useRef<HTMLDivElement>(null);
  const { t, l } = usePrefs();
  useCatalog();
  const slides = latestProducts(SLIDES);
  const [index, setIndex] = useState(0);
  const current = slides[Math.min(index, slides.length - 1)] as (typeof slides)[number] | undefined;
  const category = current && getCategoryOf(current.id);

  // Автоматаар солигдоно (хөдөлгөөн хасах горимд солигдохгүй). Гараар сонговол хугацаа шинээр эхэлнэ.
  useEffect(() => {
    if (document.documentElement.classList.contains('no-motion') || slides.length < 2) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => clearTimeout(id);
  }, [index, slides.length]);

  // Хулганад маш зөөлөн, удаан хариу өгнө: зураг, тоосонцор эсрэг чиглэлд хөдөлж гүн мэдрэмж өгнө
  useEffect(() => {
    const el = stage.current;
    if (!el || document.documentElement.classList.contains('no-motion')) return;

    const slow = { duration: 1.6, ease: 'power3.out' };
    const fast = { duration: 1.2, ease: 'power3.out' };
    const pick = (sel: string) => el.querySelector(sel);
    const slidesX = gsap.quickTo(pick('.hero__slides'), 'x', slow);
    const slidesY = gsap.quickTo(pick('.hero__slides'), 'y', slow);
    const dustX = gsap.quickTo(pick('.hero__dust'), 'x', slow);
    const dustY = gsap.quickTo(pick('.hero__dust'), 'y', slow);
    const glowX = gsap.quickTo(pick('.hero__glow'), 'x', fast);
    const glowY = gsap.quickTo(pick('.hero__glow'), 'y', fast);
    const glow = pick('.hero__glow');

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / innerWidth; // -0.5..0.5
      const ny = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      slidesX(nx * -16);
      slidesY(ny * -10);
      dustX(nx * 34);
      dustY(ny * 20);
      glowX(e.clientX - r.left);
      glowY(e.clientY - r.top);
      const inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      gsap.to(glow, { opacity: inside ? 1 : 0, duration: 1.2 });
    };
    addEventListener('pointermove', onMove);
    return () => removeEventListener('pointermove', onMove);
  }, []);

  return (
    <section className="hero" id="top" data-pal="hero">
      <div className="hero__copy">
        <Chip data-hero>{t.hero.chip}</Chip>
        <h1 className="hero__title" data-hero>
          {t.hero.title[0]}<em>{t.hero.title[1]}</em>{t.hero.title[2]}
        </h1>
        <p className="hero__sub" data-hero>{t.hero.sub}</p>
        <Button href="#catalog" data-hero>{t.hero.cta}</Button>
      </div>

      <div className="hero__stage" ref={stage} data-hero>
        <div className="hero__orb" aria-hidden="true" />

        <div className="hero__slab glass">
          <div className="hero__frame">
            <div className="hero__slides">
              {slides.map((p, i) => (
                <img key={p.id} className="hero__slide" data-active={i === index} src={p.img} width={1000} height={1000} fetchPriority={i === 0 ? 'high' : 'low'} decoding="async" alt={i === index ? l(p.name) : ''} />
              ))}
            </div>

            <div className="hero__beams" aria-hidden="true"><i /><i /><i /></div>
            <div className="hero__dust" aria-hidden="true">
              {DUST.map((style, i) => <i key={i} style={style} />)}
            </div>
            <div className="hero__glow" />

            {slides.length > 1 && <div className="hero__dots" style={{ '--interval': `${INTERVAL}ms` } as CSSProperties}>
              {slides.map((p, i) => (
                <button
                  key={p.id} type="button" className="hero__dot" aria-label={l(p.name)}
                  data-active={i === index} data-done={i < index} onClick={() => setIndex(i)}
                />
              ))}
            </div>}
          </div>
        </div>

        {current && (
          <div className="hero__tag glass">
            <b key={current.id}>{l(current.name)}</b>
            <span>{category && l(category.name)}</span>
          </div>
        )}
      </div>
    </section>
  );
}
