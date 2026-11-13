import { useEffect, useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { navigate, paths } from '@/shared/router';
import { usePageMeta } from '@/shared/seo';
import { Button, Logo } from '@/shared/ui';
import { useAuth } from '@/features/auth';

/** /reset?token=… — и-мэйлийн холбоосоор шинэ нууц үг тавиад шууд нэвтэрнэ */
export function ResetPage() {
  const { t } = usePrefs();
  const a = t.auth;
  const r = a.reset;
  const { resetPassword, openLogin, closeLogin } = useAuth();
  useEffect(() => closeLogin(), [closeLogin]); // нэвтрэх цонхны холбоосоор ирсэн бол цонхыг хаана
  usePageMeta({ title: r.title });
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState<{ password?: string; confirm?: string; link?: boolean; failed?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const codes = { ...a.errors, mismatch: t.profile.password.errors.mismatch } as Record<string, string>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (form.password !== form.confirm) { setError({ confirm: 'mismatch' }); return; }
    setBusy(true);
    const res = await resetPassword(token, form.password);
    setBusy(false);
    if (res.ok) { navigate(res.user.role === 'admin' ? paths.admin : paths.profile, { replace: true }); return; }
    setError(res.invalid ? { link: true } : res.errors.password ? { password: res.errors.password } : { failed: true });
  };

  const again = () => { navigate(paths.home, { replace: true }); openLogin(); };

  return (
    <section className="page wrap reset">
      <form className="glass profile-form profile-form--narrow auth" onSubmit={submit} noValidate>
        <div className="auth__brand"><Logo size={28} /></div>
        <h1 className="h2 auth__title">{r.title}</h1>
        {!token || error.link ? (
          <>
            <p className="auth__note">{r.invalid}</p>
            <button type="button" className="pill auth__wide" onClick={again}>{a.signIn}</button>
          </>
        ) : (
          <>
            {(['password', 'confirm'] as const).map((key) => (
              <label key={key} className="field field--wide">
                <span className="field__label">{r[key]}</span>
                <input className="control" type="password" autoComplete="new-password" maxLength={100} value={form[key]} aria-invalid={error[key] ? true : undefined}
                  onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setError({}); }} />
                {error[key] && <span className="field__error" role="alert">{codes[error[key]!] ?? a.failed}</span>}
              </label>
            ))}
            <Button type="submit" className="btn--still auth__wide" disabled={busy || !form.password}>{busy ? a.busy : r.save}</Button>
            {error.failed && <p className="profile-form__note is-error auth__note" role="alert">{a.failed}</p>}
          </>
        )}
      </form>
    </section>
  );
}
