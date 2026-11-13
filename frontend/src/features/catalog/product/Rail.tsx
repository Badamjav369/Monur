import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ArrowIcon, IconButton } from '@/shared/ui';

/**
 * Нүүр хуудасны ангиллын бүлэгтэй (.group) ижил загвартай, гэхдээ бараанууд нэг мөрөнд хэвтээ гүйдэг (.grid--rail).
 * Олон бараа байсан ч хуудас урт болохгүй. Сумаар эсвэл хуруугаар гүйлгэнэ.
 */
export function Rail({ title, count, className = '', children }: { title: string; count: number; className?: string; children: ReactNode }) {
  const { t } = usePrefs();
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, children]);

  const go = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: 'smooth' });
  const scrollable = !(edge.start && edge.end);

  return (
    <div className={`group glass ${className}`.trim()}>
      <header className="group__head">
        <h2 className="group__name">{title}</h2>
        <span className="group__count">{count} {t.catalog.items}</span>
        <span className="group__line" />
        {/* Үргэлж зурагдана (гарчгийн өндөр өөрчлөгдөж layout shift үүсэхгүй); гүйлгэх шаардлагагүй бол нуугдана */}
        <div className="group__nav" data-idle={!scrollable || undefined} aria-hidden={!scrollable || undefined}>
          <IconButton className="group__prev" onClick={() => go(-1)} disabled={edge.start} aria-label={t.product.prev} tabIndex={scrollable ? 0 : -1}><ArrowIcon size={16} weight={2.2} /></IconButton>
          <IconButton onClick={() => go(1)} disabled={edge.end} aria-label={t.product.next} tabIndex={scrollable ? 0 : -1}><ArrowIcon size={16} weight={2.2} /></IconButton>
        </div>
      </header>
      <div className="grid grid--rail" ref={track} onScroll={measure}>{children}</div>
    </div>
  );
}
