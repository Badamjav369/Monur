import { useEffect } from 'react';
import { usePrefs } from '@/shared/prefs';
import { navigate, paths } from '@/shared/router';
import { usePageMeta } from '@/shared/seo';
import { ArrowIcon } from '@/shared/ui';
import { useAuth, VerifyNotice } from '@/features/auth';
import { PasswordForm, ProfileForm } from '@/features/profile';
import { SiteForm } from '@/features/site';
import { MyOrders } from '@/features/orders';

/** Профайл (үйлчлүүлэгч ба админ): хувийн мэдээлэл, нууц үг солих; үйлчлүүлэгчид захиалгын түүх, админд сайтын мэдээлэл. Нэвтрээгүй бол нүүр хуудас руу. */
export function ProfilePage() {
  const { t } = usePrefs();
  const { user } = useAuth();
  usePageMeta({ title: t.profile.title });

  useEffect(() => {
    if (!user) navigate(paths.home, { replace: true });
  }, [user]);

  if (!user) return null;
  return (
    <section className="page wrap">
      <a className="pill pill--filled back" href={paths.home}><ArrowIcon size={16} weight={2.2} />{t.profile.back}</a>
      <h1 className="h2">{t.profile.title}</h1>
      <VerifyNotice />
      <div className="profile-stack">
        <ProfileForm />
        <PasswordForm />
        {user.role === 'admin' && <SiteForm />}
      </div>
      {user.role === 'customer' && <MyOrders />}
    </section>
  );
}
