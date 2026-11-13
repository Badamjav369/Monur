import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ChatIcon, CloseIcon, IconButton } from '@/shared/ui';
import { useAuth } from '@/features/auth';
import { Inbox } from './Inbox';
import { submitFeedback } from './submit';

const MAX = 1000;
type Status = 'idle' | 'sending' | 'sent' | 'failed';

/**
 * Баруун доод буланд үргэлж харагдах "Санал хүсэлт" товч. Дарахад асуудлаа бичих жижиг самбар нээгдэнэ.
 * Админд оронд нь ирсэн санал хүсэлтийг харуулах цонх (Inbox). Esc эсвэл хаах товчоор хаана.
 */
export function Feedback() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Inbox /> : <Sender />;
}

function Sender() {
  const { t } = usePrefs();
  const f = t.feedback;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const area = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { if (open) area.current?.focus(); }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const close = () => { setOpen(false); if (status !== 'sending') setStatus('idle'); };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || status === 'sending') return;
    setStatus('sending');
    try {
      await submitFeedback({ message: text.trim(), page: window.location.pathname });
      setText('');
      setStatus('sent');
      timer.current = setTimeout(() => { setOpen(false); setStatus('idle'); }, 2200);
    } catch {
      setStatus('failed');
    }
  };

  return (
    <div className="feedback" onKeyDown={(e) => e.key === 'Escape' && close()}>
      {open && (
        <section className="glass feedback__panel" role="dialog" aria-label={f.title}>
          <header className="feedback__head">
            <h2 className="panel__title">{f.title}</h2>
            <IconButton onClick={close} aria-label={f.close} title={f.close}><CloseIcon /></IconButton>
          </header>
          {status === 'sent' ? (
            <p className="feedback__sent" role="status">{f.sent}</p>
          ) : (
            <form onSubmit={send} className="feedback__form" noValidate>
              <div className="area control">
                <textarea
                  ref={area} className="area__text" rows={4} maxLength={MAX} value={text} placeholder={f.placeholder} aria-label={f.title}
                  onChange={(e) => { setText(e.target.value); if (status === 'failed') setStatus('idle'); }}
                />
                <span className="area__count">{text.length} / {MAX}</span>
              </div>
              {status === 'failed' && <span className="field__error" role="alert">{f.failed}</span>}
              <button type="submit" className="pill pill--filled feedback__send" disabled={!text.trim() || status === 'sending'}>
                {status === 'sending' ? f.sending : f.submit}
              </button>
            </form>
          )}
        </section>
      )}

      <button type="button" className="glass feedback__open" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <ChatIcon /><span>{f.open}</span>
      </button>
    </div>
  );
}
