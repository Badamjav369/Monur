import type { CSSProperties } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ArrowIcon } from '@/shared/ui';

type Props = {
  shown: number;
  total: number;
  /** "Илүү" товч нэг дарахад хэд нэмэх */
  step: number;
  moreLabel: string;
  /** Анхны хэмжээнээс илүү дэлгэсэн үед "Хураах" харагдана */
  canLess: boolean;
  onMore: () => void;
  onLess: () => void;
  className?: string;
};

/** Явцын зураас + "N / M" + "Илүү … +N" + "Хураах". Бүгдийг дэлгэсний дараа ч "Хураах" үлдэж, нэг дарахад эхлэл рүү буцна. */
export function MoreBar({ shown, total, step, moreLabel, canLess, onMore, onLess, className = '' }: Props) {
  const { t } = usePrefs();
  const left = total - shown;
  return (
    <div className={`more ${className}`.trim()}>
      <div className="more__status">
        <span className="more__progress" style={{ '--progress': `${(shown / total) * 100}%` } as CSSProperties} />
        <span className="more__count">{shown} / {total}</span>
      </div>
      <div className="more__btns">
        {left > 0 && (
          <button type="button" className="pill pill--filled more__btn" onClick={onMore}>
            {moreLabel}<b className="brand more__badge">+{Math.min(step, left)}</b>
          </button>
        )}
        {canLess && (
          <button type="button" className="pill pill--dashed more__btn more__btn--ghost" onClick={onLess}>
            <span className="more__icon"><ArrowIcon size={14} weight={2.4} /></span>{t.catalog.less}
          </button>
        )}
      </div>
    </div>
  );
}
