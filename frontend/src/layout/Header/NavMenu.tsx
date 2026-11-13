import { useEffect, useRef, useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { LANGS } from '@/shared/i18n';
import { useAuth } from '@/features/auth';
import { AdminNav, NewOrdersBadge } from '@/features/admin';
import { CloseIcon, IconButton, MenuIcon, MoonIcon, SunIcon } from '@/shared/ui';

/** Нарийн дэлгэцийн цэс (CSS-ээр зөвхөн ≤860px харагдана): холбоос, админы холбоос, хэл, theme */
export function NavMenu() {
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const { user } = useAuth();
  const admin = user?.role === 'admin';
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="nav__more" ref={root}>
      <IconButton className="nav__menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? <CloseIcon size={18} /> : <MenuIcon />}
        {admin && !open && <NewOrdersBadge />}
      </IconButton>
      {/* хаалттай ч mount хэвээр (захиалгын тоо дахин татагдахгүй) */}
      <div className="select__menu glass nav__panel" hidden={!open} onClick={(e) => { if ((e.target as Element).closest('a')) setOpen(false); }}>
        <div className="nav__group">
          <a className="select__opt" href={paths.section('catalog')}>{t.nav.categories}</a>
          <a className="select__opt" href={paths.section('contact')}>{t.nav.contact}</a>
        </div>
        {admin && <AdminNav variant="menu" />}
        <div className="nav__group nav__prefs">
          <div className="seg" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button key={l} type="button" className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
          <IconButton onClick={toggleTheme} aria-label="Theme" title={theme === 'dark' ? 'Light' : 'Dark'}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </IconButton>
        </div>
      </div>
    </div>
  );
}
