import { usePrefs } from '@/shared/prefs';
import { SearchIcon, Select } from '@/shared/ui';
import type { CategoryFilter, Group } from './filter';

type Props = {
  query: string;
  onQuery: (q: string) => void;
  active: CategoryFilter;
  onActive: (c: CategoryFilter) => void;
  /** Хайлтад таарсан бүлгүүд — сонголт бүр дээрх тоо үүнээс гарна */
  groups: Group[];
  /** Enter эсвэл хайх товч дарахад */
  onSubmit: () => void;
};

/**
 * Sticky хайлт + ангиллын dropdown. Ангилал хэдэн ч болсон самбар нэг хэмжээтэй хэвээр.
 * Шинэ шүүлтүүр (эрэмбэ, материал ...) нэмэхдээ энд өөр <Select/> нэмнэ.
 */
export function FilterBar({ query, onQuery, active, onActive, groups, onSubmit }: Props) {
  const { t, l } = usePrefs();
  const total = groups.reduce((n, g) => n + g.products.length, 0);

  const options = [
    { value: 'all', label: t.catalog.all, count: total },
    ...groups.map(({ category, products }) => ({
      value: category.id,
      label: l(category.name),
      count: products.length,
      disabled: products.length === 0 && active !== category.id,
    })),
  ];

  return (
    <div className="filter">
      <div className="filter__bar glass">
        <form
          className="control search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            (document.activeElement as HTMLElement | null)?.blur(); // гар утсанд гар доош буулгана
            onSubmit();
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t.catalog.search}
            aria-label={t.catalog.search}
            enterKeyHint="search"
          />
          {query && (
            <button type="button" className="search__clear" onClick={() => onQuery('')} aria-label={t.catalog.clear}>
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
          <button type="submit" className="search__go" aria-label={t.catalog.search}>
            <SearchIcon />
          </button>
        </form>

        <Select label={t.catalog.category} value={active} options={options} onChange={onActive} />
      </div>
    </div>
  );
}
