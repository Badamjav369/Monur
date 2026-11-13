import { usePrefs } from '@/shared/prefs';
import { Logo } from '@/shared/ui';
import { paths } from '@/shared/router';
import { useSite } from '@/features/site';

/** Холбоо барих ба social холбоосууд — админ профайлаасаа оруулна (хоосон хэсэг харагдахгүй) */
export function Footer() {
  const { t } = usePrefs();
  const s = useSite();
  const hasContact = s.phone || s.email || s.address;
  const hasSocial = s.facebook || s.instagram;
  return (
    <footer className="foot wrap">
      {hasContact && (
        <div className="foot__col">
          <span className="foot__label">{t.footer.contact}</span>
          {s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a>}
          {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
          {s.address && <span>{s.address}</span>}
        </div>
      )}
      {hasSocial && (
        <div className="foot__col">
          <span className="foot__label">Social</span>
          {s.facebook && <a href={s.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
          {s.instagram && <a href={s.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
        </div>
      )}
      <div className="foot__col">
        <span className="foot__label">{t.footer.info}</span>
        <a href={paths.terms}>{t.footer.terms}</a>
        <a href={`${paths.terms}#privacy`}>{t.footer.privacy}</a>
      </div>
      <Logo size={30} />
    </footer>
  );
}
