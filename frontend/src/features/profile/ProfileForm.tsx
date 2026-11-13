import { useEffect, useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { LogoutIcon } from '@/shared/ui';
import { useAuth, type FieldErrors, type ProfileInput } from '@/features/auth';

type Field = { key: keyof ProfileInput; type: string; autoComplete: string; wide?: boolean; maxLength: number; readOnly?: boolean };

const FIELDS: Field[] = [
  { key: 'name', type: 'text', autoComplete: 'name', wide: true, maxLength: 50 },
  { key: 'email', type: 'email', autoComplete: 'email', maxLength: 100, readOnly: true }, // нэвтрэх и-мэйл тул энд солигдохгүй
  { key: 'phone', type: 'tel', autoComplete: 'tel', maxLength: 20 },
  { key: 'address', type: 'text', autoComplete: 'street-address', wide: true, maxLength: 200 },
];

const pick = (u: ProfileInput): ProfileInput => ({ name: u.name, email: u.email, phone: u.phone, address: u.address });

type Status = 'idle' | 'saving' | 'saved' | 'failed';

/** Нэвтэрсэн хэрэглэгч хувийн мэдээллээ засах форм. Шалгалтыг backend хийнэ, энд зөвхөн алдааг харуулна. */
export function ProfileForm() {
  const { t } = usePrefs();
  const { user, updateProfile, logout } = useAuth();
  const [form, setForm] = useState<ProfileInput | null>(() => (user ? pick(user) : null));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>('idle');

  // Backend-ээс шинэчлэгдсэн мэдээлэл ирэхэд форм дагаж шинэчлэгдэнэ
  useEffect(() => { if (user) setForm(pick(user)); }, [user]);

  if (!user || !form) return null;

  const dirty = FIELDS.some(({ key }) => form[key] !== user[key]);
  const saving = status === 'saving';
  const codes = t.profile.errors as Record<string, string>;

  const change = (key: keyof ProfileInput, value: string) => {
    setForm({ ...form, [key]: value });
    setErrors({ ...errors, [key]: undefined });
    setStatus('idle');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dirty || saving) return;
    setStatus('saving');
    const res = await updateProfile(form);
    if (res.ok) { setErrors({}); setStatus('saved'); return; }
    setErrors(res.errors);
    setStatus(Object.keys(res.errors).length ? 'idle' : 'failed');
  };

  return (
    <form className="glass profile-form" onSubmit={submit} noValidate>
      <h2 className="panel__title field--wide">{t.profile.personal}</h2>
      {FIELDS.map(({ key, wide, maxLength, ...input }) => {
        const code = errors[key];
        return (
          <label key={key} className={wide ? 'field field--wide' : 'field'}>
            <span className="field__label">{t.profile[key]}</span>
            <input
              className="control"
              {...input}
              maxLength={maxLength}
              value={form[key]}
              aria-invalid={code ? true : undefined}
              onChange={(e) => change(key, e.target.value)}
            />
            {code && <span className="field__error" role="alert">{codes[code] ?? t.profile.failed}</span>}
          </label>
        );
      })}

      <div className="profile-form__actions">
        <button type="submit" className="pill pill--filled" disabled={!dirty || saving}>
          {saving ? t.profile.saving : t.profile.save}
        </button>
        {status === 'saved' && <p className="profile-form__note" role="status">{t.profile.saved}</p>}
        {status === 'failed' && <p className="profile-form__note is-error" role="alert">{t.profile.failed}</p>}
        <button type="button" className="pill profile-form__logout" onClick={logout}><LogoutIcon />{t.nav.logout}</button>
      </div>
    </form>
  );
}
