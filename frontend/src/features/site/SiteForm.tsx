import { useEffect, useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ApiError, request } from '@/shared/api';
import { getToken } from '@/features/auth';
import { setSite, useSite, type SiteInfo } from './store';

type Key = keyof SiteInfo;
const FIELDS: { key: Key; type: string; wide?: boolean; placeholder?: string }[] = [
  { key: 'phone', type: 'tel' },
  { key: 'email', type: 'email' },
  { key: 'address', type: 'text', wide: true },
  { key: 'facebook', type: 'url', placeholder: 'https://facebook.com/…' },
  { key: 'instagram', type: 'url', placeholder: 'https://instagram.com/…' },
];

/** Админ: сайтын холбоо барих мэдээлэл ба social холбоосууд (footer) */
export function SiteForm() {
  const { t } = usePrefs();
  const s = t.profile.site;
  const codes = t.profile.errors as Record<string, string>;
  const site = useSite();
  const [form, setForm] = useState(site);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');

  useEffect(() => { setForm(site); }, [site]);

  const dirty = FIELDS.some(({ key }) => form[key] !== site[key]);
  const change = (key: Key, value: string) => { setForm({ ...form, [key]: value }); setErrors({ ...errors, [key]: undefined }); setStatus('idle'); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dirty || status === 'saving') return;
    setStatus('saving');
    try {
      const res = await request<{ site: SiteInfo }>('/api/admin/site', { method: 'PUT', token: getToken(), body: form });
      setSite(res.site);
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
      <h2 className="panel__title field--wide">{s.title}</h2>
      {FIELDS.map(({ key, type, wide, placeholder }) => (
        <label key={key} className={wide ? 'field field--wide' : 'field'}>
          <span className="field__label">{s[key]}</span>
          <input className="control" type={type} maxLength={200} placeholder={placeholder} value={form[key]} aria-invalid={errors[key] ? true : undefined} onChange={(e) => change(key, e.target.value)} />
          {errors[key] && <span className="field__error" role="alert">{codes[errors[key]!] ?? t.profile.failed}</span>}
        </label>
      ))}
      <div className="profile-form__actions">
        <button type="submit" className="pill pill--filled" disabled={!dirty || status === 'saving'}>{status === 'saving' ? t.profile.saving : t.profile.save}</button>
        {status === 'saved' && <p className="profile-form__note" role="status">{t.profile.saved}</p>}
        {status === 'failed' && <p className="profile-form__note is-error" role="alert">{t.profile.failed}</p>}
      </div>
    </form>
  );
}
