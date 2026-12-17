import React, { useMemo, useState } from 'react';
import { Heart, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatPkr } from '../lib/pakistan';

export function Navbar() {
  const {
    currentPath,
    navigate,
    products,
    banners,
    settings,
    cartCount,
    setCartOpen,
    wishlistIds,
    user,
    adminRole,
    language,
    setLanguage,
  } = useMarketplace();

  const [announcementOpen, setAnnouncementOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const announcement = banners.find((b) => b.placement === 'announcement' && b.active);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.active !== false &&
          (p.name.toLowerCase().includes(q) ||
            p.brandName.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    navigate(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const navItems = [
    { label: language === 'ur' ? 'تمام مصنوعات' : 'Shop All', href: '/products' },
    { label: language === 'ur' ? 'سکن کیئر' : 'Skincare', href: '/category/skincare' },
    { label: language === 'ur' ? 'کاسمیٹکس' : 'Cosmetics', href: '/category/cosmetics' },
    { label: language === 'ur' ? 'لیزر آلات' : 'Equipment', href: '/category/aesthetic-equipment' },
    { label: language === 'ur' ? 'آرڈر ٹریک' : 'Track Order', href: '/track-order' },
  ];

  return (
    <div className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      {announcementOpen && announcement && (
        <div className="bg-[#0F2342] text-white text-xs h-9 px-4 flex items-center justify-between">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate(announcement.ctaHref || '/products')}
              className="truncate text-left hover:underline font-medium"
            >
              {announcement.title}
            </button>
            <div className="flex items-center gap-4 shrink-0">
              {settings.urduLabelsEnabled && (
                <button
                  type="button"
                  onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
                  className="text-slate-200 hover:text-white underline whitespace-nowrap"
                >
                  {language === 'en' ? 'اردو' : 'English'}
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => setAnnouncementOpen(false)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="text-[32px] not-italic font-[system-ui] font-bold tracking-tight text-[#0F2342] whitespace-nowrap shrink-0"
        >
          {settings.storeName || 'Experts Aesthetic and Services'}
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-medium text-slate-600" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = currentPath.startsWith(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.href);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'border-[#0F2342] text-[#0F2342]'
                    : 'border-transparent hover:text-[#0F2342] hover:border-slate-300'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search, Account, Wishlist & Primary Bag CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            aria-label="Search catalog"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="p-2.5 text-slate-700 hover:text-[#0F2342] rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label="Wishlist"
            onClick={() => navigate('/wishlist')}
            className="relative p-2.5 text-slate-700 hover:text-[#0F2342] rounded-lg hover:bg-slate-100 transition-colors hidden sm:inline-flex"
          >
            <Heart className="w-4 h-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1.5 right-1.5 text-[10px] font-mono font-semibold text-[#0F2342]">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label="Account"
            onClick={() => navigate(user ? '/account' : '/login')}
            className="p-2.5 text-slate-700 hover:text-[#0F2342] rounded-lg hover:bg-slate-100 transition-colors"
          >
            <User className="w-4 h-4" />
          </button>

          {adminRole && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F2342] border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F2342] rounded-lg hover:bg-[#193561] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            aria-label="Toggle mobile menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2.5 text-slate-700 hover:text-[#0F2342] rounded-lg hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Expandable Live Autocomplete Search Bar */}
      {searchOpen && (
        <div className="border-t border-slate-200 bg-slate-50/95 px-4 sm:px-6 py-4">
          <div className="max-w-3xl mx-auto relative">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search serums, sunscreens, cosmetics, diode lasers, or SKU..."
                className="flex-1 bg-white border border-slate-300 rounded-lg px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2342]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-medium rounded-lg hover:bg-[#193561] whitespace-nowrap"
              >
                Search
              </button>
            </form>
            {suggestions.length > 0 && (
              <div className="mt-2 bg-white border border-slate-200 rounded-lg shadow-lg divide-y divide-slate-100">
                {suggestions.map((item) => {
                  const price =
                    item.discountedPricePkr && item.discountedPricePkr < item.regularPricePkr
                      ? item.discountedPricePkr
                      : item.regularPricePkr;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate(`/product/${item.slug}`);
                      }}
                      className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          {item.brandName} · {item.categoryName} · {item.sku}
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#0F2342] font-mono tabular-nums whitespace-nowrap">
                        {formatPkr(price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate(item.href);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/wishlist');
              }}
              className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              Wishlist ({wishlistIds.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate(user ? '/account' : '/login');
              }}
              className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {user ? 'My Account' : 'Sign In'}
            </button>
            {adminRole && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/admin');
                }}
                className="px-3 py-2 text-sm font-semibold text-[#0F2342] hover:bg-slate-50 rounded-lg"
              >
                Admin
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
