import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { Button, ChairIcon, CloseIcon, IconButton, ImageIcon, UserIcon } from '@/shared/ui';
import { useAuth } from '@/features/auth';
import { readPhoto } from '@/shared/image';
import { reviewImage, type ReviewAccess, type ReviewItem } from './useReviews';

const FIVE = [1, 2, 3, 4, 5];
const MAX = 500;

type Props = {
  access: ReviewAccess;
  /** Засах үед өөрийн үнэлгээ */
  initial?: ReviewItem;
  /** image: '' | 'keep' | data URL. Талбарын алдаа эсвэл null (амжилттай) */
  onSubmit: (rating: number, text: string, image: string) => Promise<Record<string, string> | null>;
  onCancel?: () => void;
};

/**
 * Үнэлгээ + сэтгэгдэл + хүсвэл зураг. Эрхгүй бол шалтгааныг нь харуулна:
 * нэвтрээгүй, и-мэйл баталгаажаагүй, барааг захиалаагүй. Админд форм харагдахгүй.
 */
export function ReviewForm({ access, initial, onSubmit, onCancel }: Props) {
  const { t } = usePrefs();
  const { user, openLogin } = useAuth();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(initial?.text ?? '');
  // 'keep' — хуучин зураг хэвээр
  const [photo, setPhoto] = useState(initial?.image ? 'keep' : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const r = t.product.review;

  if (access === 'admin') return null;
  if (access === 'login' || !user) {
    return (
      <div className="tile review-form review-form--note">
        <p>{r.write}</p>
        <Button onClick={openLogin} icon={<UserIcon />}>{r.login}</Button>
      </div>
    );
  }
  if (access === 'verify') {
    return (
      <div className="tile review-form review-form--note">
        <p>{r.verify}</p>
        <a className="pill pill--filled" href={paths.profile}>{t.profile.title}</a>
      </div>
    );
  }
  if (access === 'order') return <div className="tile review-form review-form--note"><p>{r.orderFirst}</p></div>;

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setPhoto(await readPhoto(file)); setError(''); } catch { setError(r.photoBad); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!rating) return setError(r.needRating);
    if (!text.trim()) return setError(r.needText);
    setBusy(true);
    const err = await onSubmit(rating, text.trim(), photo);
    setBusy(false);
    if (err) setError(err.image ? r.photoBad : r.failed);
  };

  const preview = photo === 'keep' && initial ? reviewImage(initial) : photo;

  return (
    <form className="tile review-form" onSubmit={submit} noValidate>
      <header className="review-form__head">
        <span className="brand review__avatar" aria-hidden="true">{[...user.name][0]}</span>
        <div>
          <h3 className="panel__title">{initial ? r.edit : r.write}</h3>
          <span className="review-form__user">{user.name}</span>
        </div>
        <div className="review-form__rate">
          <div role="radiogroup" aria-label={r.rate} className="rate" onMouseLeave={() => setHover(0)}>
            {FIVE.map((n) => (
              <button
                key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} / 5`}
                className={n <= (hover || rating) ? 'rate__star on' : 'rate__star'}
                onMouseEnter={() => setHover(n)} onClick={() => { setRating(n); setError(''); }}
              >
                <ChairIcon size={26} />
              </button>
            ))}
          </div>
          <output className="review-form__score">{rating ? `${rating} / 5` : r.rate}</output>
        </div>
      </header>

      <div className="area control" aria-invalid={error === r.needText ? true : undefined}>
        <textarea
          className="area__text" rows={4} maxLength={MAX} value={text} placeholder={r.placeholder} aria-label={r.comment}
          onChange={(e) => { setText(e.target.value); setError(''); }}
        />
        <span className="area__count">{text.length} / {MAX}</span>
      </div>

      <div className="review-form__foot">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        {preview ? (
          <div className="review-form__preview">
            <img src={preview} alt="" width={54} height={54} />
            <IconButton aria-label={r.removePhoto} onClick={() => setPhoto('')}><CloseIcon size={14} /></IconButton>
          </div>
        ) : (
          <button type="button" className="pill pill--dashed pill--sm" onClick={() => fileRef.current?.click()}>
            <ImageIcon size={16} />{r.addPhoto}
          </button>
        )}
        {error && <span className="field__error" role="alert">{error}</span>}
        <div className="review-form__submit">
          {onCancel && <button type="button" className="pill pill--sm" onClick={onCancel}>{r.cancel}</button>}
          <button type="submit" className="pill pill--filled" disabled={busy}>{initial ? r.update : r.submit}</button>
        </div>
      </div>
    </form>
  );
}
