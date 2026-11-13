import { useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { UserIcon } from '@/shared/ui';
import { useAuth, VerifyNotice } from '@/features/auth';
import { useCart } from './CartProvider';
import { ConfirmOrder } from './ConfirmOrder';
import { submitOrder } from './submit';

/** "Захиалга илгээгдлээ" төлөв */
export function OrderSent() {
  const { t } = usePrefs();
  return (
    <div className="order-sent" role="status">
      <span className="brand order-sent__check" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
      <p>{t.cart.sent}</p>
      <p className="order-sent__note">{t.cart.sentNote}</p>
    </div>
  );
}

/**
 * Сагсны доод хэсэг. Нэвтрээгүй бол "Нэвтэрч захиалах"; нэвтэрсэн бол "Захиалга илгээх" → хэрэглэгчийн мэдээллийг
 * баталгаажуулах (буруу бол засах) алхам → илгээнэ. Захиалагчийн мэдээлэл нь профайлынх.
 */
export function Checkout({ onSent }: { /** Амжилттай илгээгдсэний дараа (сагс аль хэдийн цэвэрлэгдсэн) */ onSent?: () => void }) {
  const { t } = usePrefs();
  const { user, openLogin } = useAuth();
  const { lines, clear, closeCart } = useCart();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!user) {
    return (
      <div className="order">
        <button type="button" className="order__submit" onClick={() => { closeCart(); openLogin(); }}>
          <UserIcon />{t.cart.login}
        </button>
      </div>
    );
  }

  // И-мэйл баталгаажаагүй бол захиалга илгээхгүй (backend ч татгалзана)
  if (user.role === 'customer' && !user.verified) return <div className="order"><VerifyNotice compact /></div>;

  const send = async () => {
    setPending(true);
    setFailed(false);
    try {
      await submitOrder({ lines });
      clear();
      onSent?.();
    } catch {
      setFailed(true);
      setPending(false);
    }
  };

  if (!confirming) {
    return (
      <div className="order">
        <button type="button" className="order__submit" onClick={() => setConfirming(true)}>{t.cart.submit}</button>
      </div>
    );
  }

  return <ConfirmOrder user={user} pending={pending} failed={failed} onBack={() => { setConfirming(false); setFailed(false); }} onConfirm={send} />;
}
