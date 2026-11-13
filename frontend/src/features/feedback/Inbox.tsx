import { useCallback, useEffect, useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ChatIcon, CloseIcon, IconButton, TrashIcon } from '@/shared/ui';
import { feedbackApi, type FeedbackItem } from './submit';

/** Админд: баруун доод буланд ирсэн санал хүсэлтүүдийн жижиг цонх (шинэ нь эхэнд, тоотой). */
export function Inbox() {
  const { t, lang } = usePrefs();
  const f = t.feedback;
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<FeedbackItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try { setItems((await feedbackApi.list()).feedback); } catch { setFailed(true); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const toggle = () => { if (!open) void load(); setOpen(!open); };
  const remove = async (id: string) => {
    try { await feedbackApi.remove(id); setItems((list) => (list ?? []).filter((x) => x.id !== id)); } catch { setFailed(true); }
  };
  const when = (iso: string) => new Date(iso).toLocaleString(lang === 'mn' ? 'mn-MN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="feedback" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      {open && (
        <section className="glass feedback__panel" role="dialog" aria-label={f.inbox}>
          <header className="feedback__head">
            <h2 className="panel__title">{f.inbox}</h2>
            <IconButton onClick={() => setOpen(false)} aria-label={f.close} title={f.close}><CloseIcon /></IconButton>
          </header>
          {failed && <p className="field__error" role="alert">{f.loadFailed}</p>}
          {items && items.length === 0 && <p className="admin__note">{f.none}</p>}
          <ul className="plain feedback__list">
            {(items ?? []).map((x) => (
              <li className="tile feedback__item" key={x.id}>
                <p>{x.message}</p>
                <div className="feedback__meta">
                  <span>{x.author || f.guest}{x.page && ` · ${x.page}`}<br /><time>{when(x.createdAt)}</time></span>
                  <IconButton onClick={() => void remove(x.id)} aria-label={f.remove} title={f.remove}><TrashIcon size={15} /></IconButton>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button type="button" className="glass feedback__open" aria-expanded={open} onClick={toggle}>
        <ChatIcon /><span>{f.inbox}</span>
        {items && items.length > 0 && <em className="feedback__count">{items.length}</em>}
      </button>
    </div>
  );
}
