import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { UserIcon } from '@/shared/ui';
import { useAuth } from './AuthProvider';

/**
 * Нэвтэрсэн хэрэглэгч (админ ч мөн): "Нэвтрэх" товчтой ижил pill — нэр + профайлын дүрс → профайл хуудас.
 * Нарийн дэлгэц дээр зөвхөн дүрс. Гарах товч профайл хуудасны дотор.
 */
export function Profile() {
  const { t } = usePrefs();
  const { user } = useAuth();
  if (!user) return null;
  return (
    <a className="pill nav__login is-profile" href={paths.profile} aria-label={t.nav.profile} title={t.nav.profile}>
      <span>{user.name}</span>
      <UserIcon />
    </a>
  );
}
