import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { LANGS } from '@/shared/i18n';
import { Profile, useAuth } from '@/features/auth';
import { useCart } from '@/features/cart';
import { AdminNav } from '@/features/admin';
import { CartIcon, IconButton, Logo, MoonIcon, SunIcon, UserIcon } from '@/shared/ui';
import { NavMenu } from './NavMenu';

/** Гурван хэсэгтэй: зүүн — лого, төв — холбоос, баруун — үйлдлүүд (хэл, theme, сагс, нэвтрэх). Админд баруун талд нь бөөрөнхий товчнууд. Нарийн дэлгэцэд холбоос, хэл, theme, админы товч NavMenu-д. */
export function Header() {
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const { count, openCart } = useCart();
  const { user, openLogin } = useAuth();
  return (
    <div className={user?.role === 'admin' ? 'nav-wrap is-admin' : 'nav-wrap'}>
      <nav className="nav glass">
        <Logo href={paths.section('top')} />

        <div className="nav__links">
          <a href={paths.section('catalog')}>{t.nav.categories}</a>
          <a href={paths.section('contact')}>{t.nav.contact}</a>
        </div>

        <div className="nav__actions">
          <div className="seg nav__pref" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button key={l} type="button" className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
          <IconButton className="nav__pref" onClick={toggleTheme} aria-label="Theme" title={theme === 'dark' ? 'Light' : 'Dark'}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </IconButton>

          <span className="nav__sep" aria-hidden="true" />

          <button type="button" className="brand nav__cart" onClick={openCart} aria-label={t.cart.open}>
            <CartIcon />
            {count > 0 && <span className="nav__count" key={count}>{count}</span>}
          </button>

          {/* тогтсон өргөнтэй слот: нэвтрэх/профайл солигдоход бусад элемент хөдлөхгүй */}
          <div className="nav__account">
            {user ? (
              <Profile />
            ) : (
              <button type="button" className="pill nav__login" onClick={openLogin}>
                <UserIcon />
                <span>{t.nav.login}</span>
              </button>
            )}
          </div>

          <NavMenu />
        </div>
      </nav>
      {user?.role === 'admin' && <AdminNav />}
    </div>
  );
}
