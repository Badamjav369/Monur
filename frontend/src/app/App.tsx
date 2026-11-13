import { lazy, Suspense, useEffect } from 'react';
import { PrefsProvider } from '@/shared/prefs';
import { AuthProvider, LoginModal } from '@/features/auth';
import { AddedToast, CartProvider, CartDrawer } from '@/features/cart';
import { loadCatalog } from '@/features/catalog';
import { Feedback } from '@/features/feedback';
import { Backdrop } from '@/layout/Backdrop';
import { Header } from '@/layout/Header';
import { Footer } from '@/layout/Footer';
import { HomePage } from '@/pages/HomePage';
import { usePageMeta } from '@/shared/seo';
import { useAppMotion } from './useAppMotion';
import { useRoute } from './useRoute';

// Бусад хуудас нүүр хуудсыг ачаалахад шаардлагагүй тул тусдаа файлд (дарахад л татагдана)
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminPage = lazy(() => import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const ResetPage = lazy(() => import('@/pages/ResetPage').then((m) => ({ default: m.ResetPage })));
const VerifyPage = lazy(() => import('@/pages/VerifyPage').then((m) => ({ default: m.VerifyPage })));
const TermsPage = lazy(() => import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const ProductPage = lazy(() => import('@/pages/ProductPage').then((m) => ({ default: m.ProductPage })));

function HomeMeta() {
  usePageMeta({});
  return null;
}

function Shell() {
  useAppMotion();
  useEffect(() => { void loadCatalog(); }, []); // ангилал + бараа
  const route = useRoute();
  return (
    <>
      <Backdrop />
      <Header />
      <CartDrawer />
      <AddedToast />
      <LoginModal />
      <Feedback />
      <main>
        {/* Нүүр хуудас unmount хийгдэхгүй (GSAP, шүүлтүүр, scroll хадгалагдана) — зөвхөн нуугдана */}
        <div hidden={route.page !== 'home'}><HomePage /></div>
        {route.page === 'home' && <HomeMeta />}
        <Suspense fallback={<div className="page" />}>
          {route.page === 'profile' && <ProfilePage />}
          {route.page === 'admin' && <AdminPage view={route.view} id={route.id} />}
          {route.page === 'product' && <ProductPage id={route.id} />}
          {route.page === 'reset' && <ResetPage />}
          {route.page === 'verify' && <VerifyPage />}
          {route.page === 'terms' && <TermsPage />}
        </Suspense>
        <Footer />
      </main>
    </>
  );
}

export function App() {
  return (
    <PrefsProvider>
      <AuthProvider>
        <CartProvider>
          <Shell />
        </CartProvider>
      </AuthProvider>
    </PrefsProvider>
  );
}
