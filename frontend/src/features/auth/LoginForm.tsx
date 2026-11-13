import { useEffect, useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { Button, CloseIcon, IconButton, Logo } from '@/shared/ui';
import { useAuth } from './AuthProvider';
import { ForgotForm } from './ForgotForm';
import { preloadGoogle } from './google';
import type { AuthErrors } from './types';

type Mode = 'in' | 'up' | 'forgot';
type Key = 'name' | 'phone' | 'email' | 'password' | 'address';
type Field = { key: Key; type: string; autoComplete: string; maxLength: number; up?: boolean };

/** Бүртгүүлэхэд бүгд заавал; нэвтрэхэд зөвхөн и-мэйл ба нууц үг */
const FIELDS: Field[] = [
  { key: 'name', type: 'text', autoComplete: 'name', maxLength: 50, up: true },
  { key: 'phone', type: 'tel', autoComplete: 'tel', maxLength: 20, up: true },
  { key: 'email', type: 'email', autoComplete: 'email', maxLength: 100 },
  { key: 'password', type: 'password', autoComplete: 'current-password', maxLength: 100 },
  { key: 'address', type: 'text', autoComplete: 'street-address', maxLength: 200, up: true },
];

type Failure = '' | 'invalid' | 'failed' | 'googleOff' | 'terms' | 'tooMany';

/** Нэвтрэх / бүртгүүлэх форм. Үйлчлүүлэгч, админ хоёул и-мэйл + нууц үгээр орно; шалгалтыг backend хийнэ. */
export function LoginForm({ onClose }: { onClose: () => void }) {
  const { t } = usePrefs();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<Mode>('in');
  const [form, setForm] = useState<Record<Key, string>>({ name: '', phone: '', email: '', password: '', address: '' });
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [failure, setFailure] = useState<Failure>('');
  const [busy, setBusy] = useState(false);
  const a = t.auth;
  const codes = a.errors as Record<string, string>;
  const up = mode === 'up';

  useEffect(() => { preloadGoogle().catch(() => undefined); }, []);

  const reset = () => { setMode(up ? 'in' : 'up'); setErrors({}); setFailure(''); };
  const change = (key: Key, value: string) => { setForm({ ...form, [key]: value }); setErrors({ ...errors, [key]: undefined }); setFailure(''); };

  /** Үр дүн: амжилттай бол LoginModal хэрэглэгч гарч ирмэгц цонхыг хааж (админ бол /admin руу) шилжүүлнэ */
  const finish = (res: Awaited<ReturnType<typeof signIn>>) => {
    if (res.ok) return;
    setBusy(false);
    setErrors(res.errors);
    if (res.reason === 'cancelled') setFailure('');
    else if (res.reason === 'unavailable') setFailure('googleOff');
    else if (res.reason === 'tooMany') setFailure('tooMany');
    // Google-ээр шинэ хэрэглэгч: бүртгүүлэх хэсэгт нөхцөлийг зөвшөөрүүлнэ
    else if (res.reason === 'terms') { setMode('up'); setFailure('terms'); }
    else if (res.invalid) setFailure('invalid');
    else if (!Object.keys(res.errors).length) setFailure('failed');
  };

  const run = async (call: () => ReturnType<typeof signIn>) => {
    if (busy) return;
    setBusy(true);
    setErrors({});
    setFailure('');
    finish(await call());
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (up && !accept) { setErrors({ accept: 'required' }); return; }
    void run(() => (up ? signUp({ ...form, accept }) : signIn(form.email, form.password)));
  };

  const google = () => {
    if (up && !accept) { setErrors({ accept: 'required' }); return; }
    void run(() => signInWithGoogle(up && accept));
  };

  const head = (title: string) => (
    <>
      <IconButton className="auth__close" onClick={onClose} aria-label={a.close}><CloseIcon /></IconButton>
      <div className="auth__brand"><Logo size={28} /></div>
      <h2 className="h2 auth__title">{title}</h2>
    </>
  );

  if (mode === 'forgot') {
    return (
      <div className="glass profile-form auth">
        {head(a.forgot.title)}
        <ForgotForm email={form.email} onBack={() => setMode('in')} />
      </div>
    );
  }

  return (
    <form className="glass profile-form auth" onSubmit={submit} noValidate>
      {head(up ? a.signUp : a.signIn)}

      {FIELDS.filter((f) => !f.up || up).map(({ key, up: _up, autoComplete, ...input }) => {
        const code = errors[key];
        const wide = !up || key === 'address';
        return (
          <label key={key} className={wide ? 'field field--wide' : 'field'}>
            <span className="field__label">{a[key]}</span>
            <input
              className="control"
              {...input}
              autoComplete={key === 'password' && up ? 'new-password' : autoComplete}
              placeholder={key === 'email' ? 'name@gmail.com' : undefined}
              value={form[key]}
              aria-invalid={code ? true : undefined}
              onChange={(e) => change(key, e.target.value)}
            />
            {code && <span className="field__error" role="alert">{codes[code] ?? a.failed}</span>}
            {key === 'password' && !up && <button type="button" className="auth__link" onClick={() => setMode('forgot')}>{a.forgot.link}</button>}
          </label>
        );
      })}

      {up && (
        <div className="field field--wide">
          <label className="auth__accept">
            <input type="checkbox" checked={accept} aria-invalid={errors.accept ? true : undefined} onChange={(e) => { setAccept(e.target.checked); setErrors({ ...errors, accept: undefined }); setFailure(''); }} />
            <span>{a.accept[0]}<a href={paths.terms} target="_blank" rel="noopener">{a.accept[1]}</a>{a.accept[2]}</span>
          </label>
          {errors.accept && <span className="field__error" role="alert">{a.acceptRequired}</span>}
        </div>
      )}

      <Button type="submit" className="btn--still auth__wide" disabled={busy}>{busy ? a.busy : up ? a.signUp : a.signIn}</Button>
      {failure && <p className="profile-form__note is-error auth__note" role="alert">{a[failure]}</p>}

      <div className="auth__or" role="separator"><span>{a.or}</span></div>

      <button type="button" className="pill auth__wide" disabled={busy} onClick={google}>{a.google}</button>

      <p className="auth__switch">
        <span>{up ? a.hasAccount : a.noAccount}</span>
        <button type="button" className="pill pill--sm pill--dashed" onClick={reset}>{up ? a.signIn : a.signUp}</button>
      </p>
    </form>
  );
}
