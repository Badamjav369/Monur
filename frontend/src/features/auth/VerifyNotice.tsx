import { useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { useAuth } from './AuthProvider';

/**
 * И-мэйл баталгаажаагүй үйлчлүүлэгчид: тайлбар + "Дахин илгээх". Захиалга, үнэлгээ баталгаажсаны дараа нээгдэнэ.
 * Хөгжүүлэлтэд (и-мэйл тохируулаагүй) холбоосыг шууд харуулна.
 */
export function VerifyNotice({ compact = false }: { compact?: boolean }) {
  const { t } = usePrefs();
  const v = t.auth.verify;
  const { user, resendVerify, devVerifyLink } = useAuth();
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent' | 'many' | 'failed'>('idle');
  if (!user || user.role !== 'customer' || user.verified) return null;

  const resend = async () => {
    if (status === 'busy') return;
    setStatus('busy');
    const res = await resendVerify();
    setStatus(res.ok ? 'sent' : res.tooMany ? 'many' : 'failed');
  };

  return (
    <div className={compact ? 'tile verify verify--compact' : 'tile verify'} role="status">
      <div className="verify__text">
        <b>{v.notice}</b>
        <span>{v.hint.replace('{email}', user.email)}</span>
        {devVerifyLink && <a href={devVerifyLink}>{v.devLink}</a>}
      </div>
      <button type="button" className="pill pill--sm pill--filled" disabled={status === 'busy' || status === 'sent'} onClick={() => void resend()}>
        {status === 'sent' ? v.resent : status === 'many' ? t.auth.tooMany : status === 'failed' ? t.auth.failed : v.resend}
      </button>
    </div>
  );
}
