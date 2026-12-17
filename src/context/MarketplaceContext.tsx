import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsAdminUser,
  ensureUserProfile,
  fetchBanners,
  fetchBrands,
  fetchCartFromFirestore,
  fetchCategories,
  fetchProducts,
  fetchWebsiteSettings,
  fetchWishlistFromFirestore,
  syncCartToFirestore,
  syncWishlistToFirestore,
} from '../services/firestoreService';
import {
  DEFAULT_WEBSITE_SETTINGS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CATEGORIES,
} from '../data/seedCatalog';
import type {
  AdminRole,
  Banner,
  Brand,
  CartItem,
  Category,
  Product,
  UserProfile,
  WebsiteSetting,
} from '../types/marketplace';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface MarketplaceContextValue {
  currentPath: string;
  navigate: (to: string) => void;
  authReady: boolean;
  hydratingAuth: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  adminRole: AdminRole | null;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  refreshAuthSession: () => Promise<void>;
  logout: () => Promise<void>;
  products: Product[];
  categories: Category[];
  brands: Brand[];
  banners: Banner[];
  settings: WebsiteSetting;
  catalogLoading: boolean;
  catalogEmptyInDb: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalPkr: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, variationName?: string) => void;
  updateCartQty: (productId: string, variationName: string | undefined, qty: number) => void;
  removeFromCart: (productId: string, variationName?: string) => void;
  clearCart: () => void;
  appliedCouponCode: string;
  setAppliedCouponCode: (code: string) => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  language: 'en' | 'ur';
  setLanguage: (lang: 'en' | 'ur') => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const LOCAL_CART_KEY = 'dermaverve_cart_v1';
const LOCAL_WISHLIST_KEY = 'dermaverve_wishlist_v1';

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname + window.location.search);
  const [authReady, setAuthReady] = useState(false);
  const [hydratingAuth, setHydratingAuth] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES as Category[]);
  const [brands, setBrands] = useState<Brand[]>(SEED_BRANDS as Brand[]);
  const [banners, setBanners] = useState<Banner[]>(SEED_BANNERS as Banner[]);
  const [settings, setSettings] = useState<WebsiteSetting>({ ...DEFAULT_WEBSITE_SETTINGS, updatedAt: null });
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogEmptyInDb, setCatalogEmptyInDb] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
      setCurrentPath(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPop = () => setCurrentPath(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [dbProducts, dbCats, dbBrands, dbBanners, dbSettings] = await Promise.all([
        fetchProducts(500),
        fetchCategories(),
        fetchBrands(),
        fetchBanners(),
        fetchWebsiteSettings(),
      ]);
      setProducts(dbProducts);
      setCatalogEmptyInDb(dbProducts.length === 0);
      if (dbCats.length > 0) setCategories(dbCats);
      if (dbBrands.length > 0) setBrands(dbBrands);
      if (dbBanners.length > 0) setBanners(dbBanners);
      setSettings(dbSettings);
    } catch (err) {
      console.error('Catalog refresh error:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const hydrateUserSession = useCallback(async (firebaseUser: User) => {
    setHydratingAuth(true);
    try {
      const [profileRes, adminRes, cartRes, wishRes] = await Promise.allSettled([
        ensureUserProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          emailVerified: firebaseUser.emailVerified,
        }),
        checkIsAdminUser(
          firebaseUser.uid,
          firebaseUser.email,
          firebaseUser.emailVerified,
          firebaseUser.displayName
        ),
        fetchCartFromFirestore(firebaseUser.uid),
        fetchWishlistFromFirestore(firebaseUser.uid),
      ]);

      if (profileRes.status === 'fulfilled') {
        setUserProfile(profileRes.value);
      } else {
        console.error('Profile hydration error:', profileRes.reason);
      }

      if (adminRes.status === 'fulfilled') {
        setAdminRole(adminRes.value);
      } else {
        console.error('Admin verification error:', adminRes.reason);
        setAdminRole(null);
      }

      if (cartRes.status === 'fulfilled' && cartRes.value && cartRes.value.items.length > 0) {
        setCart(cartRes.value.items);
        if (cartRes.value.couponCode) setAppliedCouponCode(cartRes.value.couponCode);
      }
      if (wishRes.status === 'fulfilled' && wishRes.value.length > 0) {
        setWishlistIds(wishRes.value);
      }
    } finally {
      setHydratingAuth(false);
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await hydrateUserSession(firebaseUser);
      } else {
        setUserProfile(null);
        setAdminRole(null);
        setHydratingAuth(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, [hydrateUserSession]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota
    }
    if (authReady && user) {
      const timer = window.setTimeout(() => {
        void syncCartToFirestore(user.uid, cart, appliedCouponCode).catch(() => undefined);
      }, 600);
      return () => window.clearTimeout(timer);
    }
  }, [cart, appliedCouponCode, authReady, user]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore quota
    }
    if (authReady && user) {
      const timer = window.setTimeout(() => {
        void syncWishlistToFirestore(user.uid, wishlistIds).catch(() => undefined);
      }, 600);
      return () => window.clearTimeout(timer);
    }
  }, [wishlistIds, authReady, user]);

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setUser(cred.user);
    await hydrateUserSession(cred.user);
    showToast('Signed in successfully.', 'success');
  }, [hydrateUserSession, showToast]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(cred.user);
      await hydrateUserSession(cred.user);
      showToast('Welcome back.', 'success');
    },
    [hydrateUserSession, showToast]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user).catch(() => undefined);
      setUser(cred.user);
      await hydrateUserSession(cred.user);
      showToast('Account created. Verification email sent.', 'success');
    },
    [hydrateUserSession, showToast]
  );

  const requestPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      showToast('Password reset link sent to your email.', 'success');
    },
    [showToast]
  );

  const sendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast(`Verification email sent to ${auth.currentUser.email}.`, 'success');
  }, [showToast]);

  const refreshAuthSession = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    await current.reload();
    await current.getIdToken(true);
    setUser(auth.currentUser);
    if (auth.currentUser) {
      await hydrateUserSession(auth.currentUser);
    }
  }, [hydrateUserSession]);

  const logout = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out.', 'info');
  }, [showToast]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, variationName?: string) => {
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return;
      }
      const basePrice =
        product.discountedPricePkr && product.discountedPricePkr > 0 && product.discountedPricePkr < product.regularPricePkr
          ? product.discountedPricePkr
          : product.regularPricePkr;
      const matchedVar = variationName
        ? product.variations?.find((v) => v.name === variationName)
        : undefined;
      const unitPricePkr = Math.max(1, basePrice + (matchedVar?.priceDeltaPkr ?? 0));
      const sku = matchedVar?.sku || product.sku;
      const maxStock = matchedVar?.stock ?? product.stock;

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === product.id && i.variationName === variationName);
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(maxStock, updated[idx].quantity + quantity);
          updated[idx] = { ...updated[idx], quantity: nextQty, unitPricePkr, maxStock };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            slug: product.slug,
            sku,
            categorySlug: product.categorySlug,
            image: product.images[0] || '',
            unitPricePkr,
            variationName,
            quantity: Math.min(maxStock, Math.max(1, quantity)),
            weightGrams: product.weightGrams || 300,
            maxStock,
          },
        ];
      });
      setCartOpen(true);
      showToast(`Added ${product.name} to bag.`, 'success');
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, variationName: string | undefined, qty: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.variationName === variationName) {
            return { ...item, quantity: Math.min(item.maxStock, qty) };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: string, variationName?: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.variationName === variationName)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode('');
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
        return next;
      });
    },
    [showToast]
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotalPkr = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPricePkr * item.quantity, 0),
    [cart]
  );

  const value: MarketplaceContextValue = {
    currentPath,
    navigate,
    authReady,
    hydratingAuth,
    user,
    userProfile,
    adminRole,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    requestPasswordReset,
    sendVerificationEmail,
    refreshAuthSession,
    logout,
    products,
    categories,
    brands,
    banners,
    settings,
    catalogLoading,
    catalogEmptyInDb,
    refreshCatalog,
    cart,
    cartCount,
    cartSubtotalPkr,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    appliedCouponCode,
    setAppliedCouponCode,
    wishlistIds,
    toggleWishlist,
    language,
    setLanguage,
    showToast,
  };

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 left-5 z-50 flex flex-col gap-2 max-w-sm no-print" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-lg text-sm font-medium shadow-lg border transition-all ${
                t.tone === 'error'
                  ? 'bg-red-950 text-white border-red-800'
                  : t.tone === 'success'
                  ? 'bg-[#0F2342] text-white border-[#1E3A66]'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
