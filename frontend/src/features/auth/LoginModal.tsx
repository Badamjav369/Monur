import { useEffect, useRef } from 'react';
import { usePrefs } from '@/shared/prefs';
import { navigate, paths } from '@/shared/router';
import { useAuth } from './AuthProvider';
import { LoginForm } from './LoginForm';

/**
 * Нэвтрэх цонх: нүүр хуудас (эсвэл байгаа хуудас) дээр гарч ирж, арын дэлгэц бүдгэрнэ.
 * Esc эсвэл арын дэвсгэр дээр дарж хаана. Админ нэвтэрвэл /admin руу, үйлчлүүлэгч бол байсан хуудсандаа үлдэнэ.
 */
export function LoginModal() {
  const { t } = usePrefs();
  const { user, loginOpen, loginSession, closeLogin } = useAuth();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loginOpen || !user) return;
    closeLogin();
    if (user.role === 'admin') navigate(paths.admin);
  }, [loginOpen, user, closeLogin]);

  useEffect(() => {
    if (!loginOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeLogin();
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    box.current?.querySelector('input')?.focus();
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [loginOpen, closeLogin]);

  return (
    <div className="modal" data-open={loginOpen} inert={!loginOpen}>
      <div className="modal__scrim" onClick={closeLogin} />
      <div className="modal__box" ref={box} role="dialog" aria-modal="true" aria-label={t.auth.signIn}>
        <LoginForm key={loginSession} onClose={closeLogin} />
      </div>
    </div>
  );
}
