import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePrefs } from '@/shared/prefs';
import { ArrowIcon } from '@/shared/ui';
import { getCategories } from './api';
import { useCatalog } from './custom';
import { searchGroups, type CategoryFilter } from './filter';
import { FilterBar } from './FilterBar';
import { MoreBar } from './MoreBar';
import { ProductCard } from './ProductCard';

/** "Бүгд" харагдац: ангилал бүрээс хэдэн бараа урьдчилж үзүүлэх, нэг дор хэдэн ангилал гаргах */
const PREVIEW = 4;
const CATS_PAGE = 4;
/** Нэг ангилал сонгосон харагдац: нэг дор хэдэн бараа гаргах */
const PAGE_ONE = 12;

/**
 * Хайлт + ангиллын шүүлтүүртэй бүтээгдэхүүний жагсаалт. Хоёр харагдацтай:
 * - "Бүгд": ангилал бүр цөөн бараагаар (preview) харагдаж, "Бүгдийг харах" дарахад тэр ангилал руу орно.
 *   Ангилал олон бол эхний цөөнийг л гаргаад "Илүү ангилал" товчоор нэмнэ — 100 ангилалтай ч урт гүйлгэхгүй.
 * - Нэг ангилал: бүх бараа, "Илүү харуулах" товчоор хэсэг хэсгээр нэмэгдэнэ.
 */
export function Catalog({ onAdd }: { onAdd?: (id: string) => void }) {
  const { t, l } = usePrefs();
  useCatalog();
  const categories = getCategories();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<CategoryFilter>('all');
  const [catsShown, setCatsShown] = useState(CATS_PAGE); // "Бүгд" дээр харагдаж буй ангиллын тоо
  const [extra, setExtra] = useState(0); // нэг ангилал дээр нэмж ачаалсан барааны тоо
  const results = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const prevActive = useRef<CategoryFilter>('all');

  const single = active !== 'all';
  const groups = useMemo(() => searchGroups(categories, query), [categories, query]);
  const matched = groups.filter((g) => g.products.length > 0);
  const visible = single ? matched.filter((g) => g.category.id === active) : matched.slice(0, catsShown);

  const toTop = () => document.getElementById('catalog')?.scrollIntoView({ block: 'start', behavior: 'instant' });

  /** Нэг ангилалд ороход "Бүгд" харагдацын scroll-ыг хадгалж, "Буцах"-аар яг тэр байрлалд нь буцна */
  const savedScroll = useRef<number | null>(null);
  const choose = (next: CategoryFilter) => {
    if (active === 'all' && next !== 'all') savedScroll.current = window.scrollY;
    setActive(next);
  };

  // Хайлт өөрчлөгдөхөд ангиллын тоог эхнээс нь эхлүүлнэ ("Бүгд" руу буцахад дэлгэсэн ангилал хэвээр үлдэнэ)
  useEffect(() => { setCatsShown(CATS_PAGE); savedScroll.current = null; }, [query]);

  // Шүүлт өөрчлөгдөхөд нэмж ачаалснаа цэвэрлэнэ. Ангилал солигдвол гарчиг руу, "Бүгд" руу буцвал өмнөх байрлал руу;
  // хайлт бол дүнгийн эх дээш гарсан үед л гарчиг руу (агшилт хийсэн хуудсанд smooth гүйлгэлт тасалддаг тул instant)
  useEffect(() => {
    setExtra(0);
    if (first.current) { first.current = false; prevActive.current = active; return; }
    const categoryChanged = prevActive.current !== active;
    prevActive.current = active;
    const saved = savedScroll.current;
    if (categoryChanged && active === 'all' && saved !== null) {
      savedScroll.current = null;
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: saved, behavior: 'instant' })));
      return;
    }
    const el = results.current;
    if (categoryChanged || (el && el.getBoundingClientRect().top < 140)) requestAnimationFrame(toTop);
  }, [query, active]);

  // Өндөр өөрчлөгдсөн тул scroll-ын байрлалуудыг шинэчилнэ
  useEffect(() => { ScrollTrigger.refresh(); }, [query, active, catsShown, extra]);

  /** Хураасны дараа жагсаалтын эхэнд (гарчиг + шүүлтүүр) буцна — урт жагсаалтын доороос гүйлгэж өгсөхгүй */
  const collapse = (fn: () => void) => { fn(); requestAnimationFrame(toTop); };
  /** "Илүү" дарсны дараа шинээр гарсан эхний элемент рүү гүйнэ (render дууссаны дараа) */
  const reveal = (elId: string) =>
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(elId)?.scrollIntoView({ block: 'start', behavior: 'smooth' })));
  const reset = () => { savedScroll.current = null; setQuery(''); setActive('all'); };

  return (
    <section className="catalog" data-pal="catalog">
      <div className="wrap">
        {/* #catalog якорь гарчиг дээр: холбоосоор орход гарчиг nav-ын яг доор байрлана */}
        <h2 className="h2" id="catalog">{t.catalog.title}</h2>

        <FilterBar query={query} onQuery={setQuery} active={active} onActive={choose} groups={groups} onSubmit={toTop} />

        <div className="results" ref={results}>
          {/* Нэг ангилалд орсон үед бүх ангилал руу буцах (product хуудасны "Буцах"-тай ижил товч) */}
          {single && visible.length > 0 && (
            <button type="button" className="pill pill--filled back" onClick={() => choose('all')}>
              <ArrowIcon size={16} weight={2.2} />{t.catalog.back}
            </button>
          )}
          {visible.length === 0 ? (
            // Каталог бүхэлдээ хоосон (бараа хараахан нэмэгдээгүй) эсвэл хайлтад таарсангүй
            groups.every((g) => g.category.products.length === 0) ? (
              <div className="empty glass"><p>{t.catalog.soon}</p></div>
            ) : (
              <div className="empty glass">
                <p>{t.catalog.empty}</p>
                <button type="button" className="pill" onClick={reset}>{t.catalog.reset}</button>
              </div>
            )
          ) : (
            visible.map(({ category, products }, i) => {
              const id = category.id;
              const limit = single ? PAGE_ONE + extra : PREVIEW;
              const shown = products.slice(0, limit);
              const left = products.length - shown.length;
              return (
                <div className="group glass" id={`cat-${id}`} key={id} data-reveal>
                  <header className="group__head">
                    <span className="group__idx">{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="group__name">{l(category.name)}</h3>
                    <span className="group__count">{products.length} {t.catalog.items}</span>
                    <span className="group__line" />
                    {!single && left > 0 && (
                      <button type="button" className="group__all" onClick={() => choose(id)}>
                        {t.catalog.seeAll}<ArrowIcon />
                      </button>
                    )}
                  </header>

                  <div className="grid">
                    {shown.map((p, n) => (
                      <ProductCard key={p.id} product={p} onAdd={onAdd} delay={Math.min(n % PAGE_ONE, 8)} />
                    ))}
                  </div>

                  {single && products.length > PAGE_ONE && (
                    <MoreBar
                      shown={shown.length} total={products.length} step={PAGE_ONE} moreLabel={t.catalog.more} canLess={extra > 0}
                      onMore={() => { setExtra((e) => e + PAGE_ONE); reveal(`p-${products[shown.length].id}`); }} onLess={() => collapse(() => setExtra(0))}
                    />
                  )}
                </div>
              );
            })
          )}

          {!single && matched.length > CATS_PAGE && (
            <MoreBar
              className="more--cats" shown={Math.min(catsShown, matched.length)} total={matched.length} step={CATS_PAGE}
              moreLabel={t.catalog.moreCats} canLess={catsShown > CATS_PAGE}
              onMore={() => { setCatsShown((n) => n + CATS_PAGE); reveal(`cat-${matched[catsShown].category.id}`); }} onLess={() => collapse(() => setCatsShown(CATS_PAGE))}
            />
          )}
        </div>
      </div>
    </section>
  );
}
