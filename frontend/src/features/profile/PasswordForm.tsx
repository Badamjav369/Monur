import { useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ApiError } from '@/shared/api';
import { authApi, getToken, useAuth } from '@/features/auth';

type Key = 'current' | 'next' | 'confirm';
const FIELDS: { key: Key; autoComplete: string; wide?: boolean }[] = [
  { key: 'current', autoComplete: 'current-password', wide: true },
  { key: 'next', autoComplete: 'new-password' },
  { key: 'confirm', autoComplete: 'new-password' },
];
const EMPTY = { current: '', next: '', confirm: '' };

/** Нууц үг солих (үйлчлүүлэгч ба админ). Google-ээр бүртгүүлсэн, нууц үггүй хэрэглэгч одоогийн нууц үггүйгээр тавина. */
export function PasswordForm() {
  const { t } = usePrefs();
  const p = t.profile.password;
  const codes = { ...t.profile.errors, ...p.errors } as Record<string, string>;
  const { adoptSession } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');

  const change = (key: Key, value: string) => { setForm({ ...form, [key]: value }); setErrors({ ...errors, [key]: undefined }); setStatus('idle'); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'saving') return;
    if (form.next !== form.confirm) { setErrors({ confirm: 'mismatch' }); return; }
    setStatus('saving');
    try {
      // Бусад төхөөрөмж дээрх нэвтрэлт хүчингүй болж, энэ төхөөрөмж шинэ token авна
      const session = await authApi.password(getToken(), form.current, form.next);
      adoptSession(session.token, session.user);
      setForm(EMPTY);
      setErrors({});
      setStatus('saved');
    } catch (err) {
      const fields = (err instanceof ApiError ? (err.errors ?? {}) : {}) as Partial<Record<Key, string>>;
      setErrors(fields);
      setStatus(Object.keys(fields).length ? 'idle' : 'failed');
    }
  };

  return (
    <form className="glass profile-form" onSubmit={submit} noValidate>
      <h2 className="panel__title field--wide">{p.title}</h2>
      {FIELDS.map(({ key, autoComplete, wide }) => (
        <label key={key} className={wide ? 'field field--wide' : 'field'}>
          <span className="field__label">{p[key]}</span>
          <input className="control" type="password" autoComplete={autoComplete} maxLength={100} value={form[key]} aria-invalid={errors[key] ? true : undefined} onChange={(e) => change(key, e.target.value)} />
          {errors[key] && <span className="field__error" role="alert">{codes[errors[key]!] ?? t.profile.failed}</span>}
        </label>
      ))}
      <div className="profile-form__actions">
        <button type="submit" className="pill pill--filled" disabled={!form.next || status === 'saving'}>{status === 'saving' ? t.profile.saving : p.save}</button>
        {status === 'saved' && <p className="profile-form__note" role="status">{p.saved}</p>}
        {status === 'failed' && <p className="profile-form__note is-error" role="alert">{t.profile.failed}</p>}
      </div>
    </form>
  );
}
