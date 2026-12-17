import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { Navbar } from './components/Navbar';
import { CartDrawer } from './components/CartDrawer';
import { Footer, WhatsAppButton } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AuthPage } from './pages/AuthPages';
import { AccountPage } from './pages/AccountPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AboutPage, ContactPage, FaqPage, PolicyPage, WishlistPage } from './pages/ContentPages';
import { AdminDashboard } from './pages/admin/AdminDashboard';

const CATEGORY_ALIASES = new Set([
  'cosmetics',
  'skincare',
  'facial-care',
  'hair-care',
  'serums',
  'creams-and-lotions',
  'acne-treatment',
  'sunscreens',
  'aesthetic-equipment',
  'laser-machines',
  'beauty-equipment-accessories',
]);

function MarketplaceRouter() {
  const { currentPath } = useMarketplace();
  const pathname = currentPath.split('?')[0].replace(/\/+$/, '') || '/';

  const renderRoute = () => {
    if (pathname === '/') return <HomePage />;
    if (pathname === '/products') return <CatalogPage />;
    if (pathname.startsWith('/category/')) {
      const slug = decodeURIComponent(pathname.slice('/category/'.length));
      return <CatalogPage categorySlug={slug} />;
    }
    const bareSlug = pathname.slice(1);
    if (CATEGORY_ALIASES.has(bareSlug)) {
      return <CatalogPage categorySlug={bareSlug} />;
    }
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.slice('/product/'.length));
      return <ProductDetailPage slug={slug} />;
    }
    if (pathname === '/cart') return <CartPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/register') return <AuthPage initialMode="register" />;
    if (pathname === '/login') return <AuthPage initialMode="login" />;
    if (pathname === '/account') return <AccountPage />;
    if (pathname === '/track-order') return <TrackOrderPage />;
    if (pathname === '/wishlist') return <WishlistPage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactPage />;
    if (pathname === '/faq') return <FaqPage />;
    if (pathname === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (pathname === '/terms-and-conditions') return <PolicyPage type="terms" />;
    if (pathname === '/return-and-refund-policy') return <PolicyPage type="returns" />;
    if (pathname === '/admin') return <AdminDashboard />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">{renderRoute()}</main>
      <Footer />
      <CartDrawer />
      <WhatsAppButton />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplaceProvider>
        <MarketplaceRouter />
      </MarketplaceProvider>
    </ErrorBoundary>
  );
}
