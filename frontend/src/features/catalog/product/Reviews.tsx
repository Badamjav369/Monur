import { useState, type CSSProperties } from 'react';
import { usePrefs } from '@/shared/prefs';
import { EditIcon, TrashIcon } from '@/shared/ui';
import { formatDate } from '../format';
import { ReviewForm } from './ReviewForm';
import { Stars } from './Stars';
import { reviewImage, type ReviewData, type ReviewItem } from './useReviews';

type Props = {
  data: ReviewData;
  onSave: (rating: number, text: string, image: string) => Promise<Record<string, string> | null>;
  onRemove: () => Promise<boolean>;
  onModerate: (id: string) => Promise<boolean>;
};

/** Дундаж үнэлгээ, оноогоор хуваарилалт, үнэлгээ бичих/засах форм, сэтгэгдлүүд (өөрийнхөө болон админд устгах). */
export function Reviews({ data, onSave, onRemove, onModerate }: Props) {
  const { t, lang } = usePrefs();
  const r = t.product.review;
  const { average, count, distribution } = data.rating;
  const mine = data.reviews.find((x) => x.mine);
  const [editing, setEditing] = useState(false);
  const [armed, setArmed] = useState('');

  const ask = (id: string, run: () => Promise<boolean>) => {
    if (armed !== id) { setArmed(id); return; }
    setArmed('');
    void run();
  };

  const actions = (x: ReviewItem) => {
    if (x.mine) {
      return (
        <div className="tabs tabs--tools review__tools">
          <button type="button" className="tab tab--icon" onClick={() => setEditing(true)}><EditIcon size={14} />{r.edit}</button>
          <button type="button" className={armed === x.id ? 'tab tab--icon is-armed' : 'tab tab--icon'} onClick={() => ask(x.id, onRemove)} onBlur={() => setArmed('')}>
            <TrashIcon size={14} />{armed === x.id ? r.confirmRemove : r.remove}
          </button>
        </div>
      );
    }
    if (data.access === 'admin') {
      return (
        <div className="tabs tabs--tools review__tools">
          <button type="button" className={armed === x.id ? 'tab tab--icon is-armed' : 'tab tab--icon'} onClick={() => ask(x.id, () => onModerate(x.id))} onBlur={() => setArmed('')}>
            <TrashIcon size={14} />{armed === x.id ? r.confirmRemove : r.remove}
          </button>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="reviews">
      <aside className="reviews__summary">
        <span className="reviews__avg">{average.toFixed(1)}</span>
        <Stars value={average} size={18} />
        <span className="reviews__count">{count} {t.product.ratings}</span>
        <ul className="plain reviews__bars">
          {distribution.map((n, i) => (
            <li key={i}>
              <span>{5 - i}</span>
              <i style={{ '--w': `${count ? (n / count) * 100 : 0}%` } as CSSProperties} />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </aside>

      <div className="reviews__main">
        {(!mine || editing) && (
          <ReviewForm
            key={mine?.updatedAt ?? 'new'} access={data.access} initial={editing ? mine : undefined}
            onSubmit={async (stars, text, image) => { const err = await onSave(stars, text, image); if (!err) setEditing(false); return err; }}
            onCancel={editing ? () => setEditing(false) : undefined}
          />
        )}
        {data.reviews.length === 0 ? <p className="reviews__empty">{r.empty}</p> : (
          <ul className="plain reviews__list">
            {data.reviews.map((x) => (
              <li className="review" key={x.id}>
                <span className="brand review__avatar" aria-hidden="true">{[...x.name][0]}</span>
                <div className="review__body">
                  <div className="review__head">
                    <b>{x.name}</b>
                    <time className="review__date" dateTime={x.createdAt}>{formatDate(x.createdAt.slice(0, 10), lang)}</time>
                    {actions(x)}
                  </div>
                  <Stars value={x.rating} size={14} />
                  <p>{x.text}</p>
                  {x.image && <img className="review__photo" src={reviewImage(x)} width={480} height={480} alt="" loading="lazy" decoding="async" />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
