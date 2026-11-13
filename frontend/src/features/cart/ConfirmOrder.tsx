import { useState, type FormEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { useAuth, type FieldErrors, type ProfileInput, type User } from '@/features/auth';

const FIELDS: { key: keyof ProfileInput; type: string; autoComplete: string; maxLength: number }[] = [
  { key: 'name', type: 'text', autoComplete: 'name', maxLength: 50 },
  { key: 'phone', type: 'tel', autoComplete: 'tel', maxLength: 20 },
  { key: 'email', type: 'email', autoComplete: 'email', maxLength: 100 },
  { key: 'address', type: 'text', autoComplete: 'street-address', maxLength: 200 },
];

const pick = (u: ProfileInput): ProfileInput => ({ name: u.name, email: u.email, phone: u.phone, address: u.address });

type Props = { user: User; pending: boolean; failed: boolean; onBack: () => void; onConfirm: () => void };

/**
 * Захиалга илгээхийн өмнө хэрэглэгчийн мэдээллийг баталгаажуулах алхам: профайлын мэдээллийг харуулж,
 * буруу бол энд шууд засна (профайлд хадгалагдана). Утас байхгүй бол борлуулагч холбогдох боломжгүй тул засах горимоор эхэлнэ.
 */
export function ConfirmOrder({ user, pending, failed, onBack, onConfirm }: Props) {
  const { t } = usePrefs();
  const { updateProfile } = useAuth();
  const [editing, setEditing] = useState(!user.phone.trim());
  const [form, setForm] = useState<ProfileInput>(() => pick(user));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const c = t.cart;
  const codes = t.profile.errors as Record<string, string>;
  const ready = !!user.name.trim() && !!user.phone.trim();

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const missing: FieldErrors = {};
    if (!form.name.trim()) missing.name = 'required';
    if (!form.phone.trim()) missing.phone = 'required';
    if (Object.keys(missing).length) return setErrors(missing);
    setSaving(true);
    setSaveFailed(false);
    const res = await updateProfile(form);
    setSaving(false);
    if (res.ok) { setErrors({}); setEditing(false); return; }
    setErrors(res.errors);
    setSaveFailed(!Object.keys(res.errors).length);
  };

  const cancel = () => { setForm(pick(user)); setErrors({}); setEditing(false); };

  return (
    <div className="order order--confirm">
      <header className="confirm__head">
        <b>{c.confirmTitle}</b>
        <span>{c.confirmHint}</span>
      </header>

      {editing ? (
        <form className="confirm__form" onSubmit={save} noValidate>
          {FIELDS.map(({ key, maxLength, ...input }) => (
            <label key={key} className="field">
              <span className="field__label">{t.profile[key]}</span>
              <input
                className="control" {...input} maxLength={maxLength} value={form[key]}
                aria-invalid={errors[key] ? true : undefined}
                onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setErrors({ ...errors, [key]: undefined }); }}
              />
              {errors[key] && <span className="field__error" role="alert">{codes[errors[key]!] ?? t.profile.failed}</span>}
            </label>
          ))}
          {saveFailed && <span className="field__error" role="alert">{t.profile.failed}</span>}
          <div className="confirm__actions">
            <button type="submit" className="pill pill--filled pill--sm" disabled={saving}>{saving ? t.profile.saving : t.profile.save}</button>
            {ready && <button type="button" className="pill pill--sm" onClick={cancel}>{c.cancel}</button>}
          </div>
        </form>
      ) : (
        <>
          <dl className="rows confirm__rows">
            {FIELDS.map(({ key }) => (
              <div key={key}><dt>{t.profile[key]}</dt><dd>{user[key] || '—'}</dd></div>
            ))}
          </dl>
          <button type="button" className="pill pill--sm confirm__edit" onClick={() => setEditing(true)}>{c.edit}</button>
        </>
      )}

      {failed && <p className="order__error" role="alert">{c.error}</p>}
      <button type="button" className="order__submit" disabled={pending || editing || !ready} onClick={onConfirm}>{c.confirm}</button>
      <button type="button" className="pill pill--sm confirm__back" onClick={onBack}>{c.back}</button>
    </div>
  );
}
