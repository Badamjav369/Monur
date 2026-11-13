import { useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ApiError } from '@/shared/api';
import { Button } from '@/shared/ui';
import { authApi } from './api';

/** Нэвтрэх цонх доторх "Нууц үгээ мартсан уу?": и-мэйл рүү сэргээх холбоос илгээнэ */
export function ForgotForm({ email: initial, onBack }: { email: string; onBack: () => void }) {
  const { t } = usePrefs();
  const a = t.auth;
  const [email, setEmail] = useState(initial);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [devLink, setDevLink] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'busy') return;
    setStatus('busy');
    setError('');
    try {
      const res = await authApi.forgot(email);
      setDevLink(res.devLink ?? '');
      setStatus('sent');
    } catch (err) {
      setError((err instanceof ApiError && err.errors?.email) || 'failed');
      setStatus('idle');
    }
  };

  const codes = a.errors as Record<string, string>;
  return (
    <form className="auth__forgot" onSubmit={submit} noValidate>
      {status === 'sent' ? (
        <p className="auth__note" role="status">
          {a.forgot.sent}
          {devLink && <><br /><a href={devLink}>{a.forgot.devLink}</a></>}
        </p>
      ) : (
        <>
          <p className="auth__note">{a.forgot.hint}</p>
          <label className="field field--wide">
            <span className="field__label">{a.email}</span>
            <input className="control" type="email" autoComplete="email" maxLength={100} placeholder="name@gmail.com" value={email} aria-invalid={error ? true : undefined}
              onChange={(e) => { setEmail(e.target.value); setError(''); }} />
            {error && <span className="field__error" role="alert">{codes[error] ?? a.failed}</span>}
          </label>
          <Button type="submit" className="btn--still auth__wide" disabled={status === 'busy'}>{status === 'busy' ? a.busy : a.forgot.send}</Button>
        </>
      )}
      <p className="auth__switch"><button type="button" className="pill pill--sm pill--dashed" onClick={onBack}>{a.forgot.back}</button></p>
    </form>
  );
}
