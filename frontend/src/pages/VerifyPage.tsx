import { useEffect, useRef, useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { navigate, paths } from '@/shared/router';
import { usePageMeta } from '@/shared/seo';
import { Logo } from '@/shared/ui';
import { useAuth } from '@/features/auth';

/** /verify?token=… — и-мэйлийн холбоосоор бүртгэлийг баталгаажуулж, нэвтрүүлээд профайл руу шилжинэ */
export function VerifyPage() {
  const { t } = usePrefs();
  const v = t.auth.verify;
  const { verifyEmail, closeLogin } = useAuth();
  usePageMeta({ title: v.title });
  const [status, setStatus] = useState<'checking' | 'done' | 'invalid' | 'failed'>('checking');
  const started = useRef(false);

  useEffect(() => {
    closeLogin();
    if (started.current) return; // StrictMode-д хоёр удаа дуудагдахаас сэргийлнэ (холбоос нэг удаагийнх)
    started.current = true;
    const token = new URLSearchParams(window.location.search).get('token') ?? '';
    if (!token) { setStatus('invalid'); return; }
    void verifyEmail(token).then((res) => {
      if (res.ok) {
        setStatus('done');
        setTimeout(() => navigate(paths.profile, { replace: true }), 1200);
      } else setStatus(res.invalid ? 'invalid' : 'failed');
    });
  }, [verifyEmail, closeLogin]);

  const text = { checking: v.checking, done: v.done, invalid: v.invalid, failed: t.auth.failed }[status];
  return (
    <section className="page wrap reset">
      <div className="glass profile-form profile-form--narrow auth">
        <div className="auth__brand"><Logo size={28} /></div>
        <h1 className="h2 auth__title">{v.title}</h1>
        <p className="auth__note" role="status">{text}</p>
        {status !== 'checking' && status !== 'done' && <a className="pill auth__wide" href={paths.profile}>{t.profile.title}</a>}
      </div>
    </section>
  );
}
