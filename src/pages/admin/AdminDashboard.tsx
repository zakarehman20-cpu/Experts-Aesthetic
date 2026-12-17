import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Database,
  FileSpreadsheet,
  Megaphone,
  PackageCheck,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { resolveAdminAccessState } from '../../lib/adminAccess';
import { formatPkr } from '../../lib/pakistan';
import {
  adminFetchAdmins,
  adminFetchAllCustomers,
  adminFetchAllOrders,
  adminFetchCoupons,
  adminFetchInquiries,
  adminFetchInventoryLogs,
  adminFetchPayments,
  adminSeedMarketplaceCatalog,
} from '../../services/firestoreService';
import type {
  AdminRole,
  CourierStatus,
  Coupon,
  InventoryLog,
  Order,
  PaymentGatewayStatus,
  PaymentRecord,
  SupportInquiry,
  UserProfile,
} from '../../types/marketplace';
import { AdminProductsPanel } from './AdminProductsPanel';
import { AdminOrdersPanel } from './AdminOrdersPanel';
import {
  AdminCustomersPanel,
  AdminInventoryPanel,
  AdminMarketingPanel,
  AdminReportsPanel,
  AdminSettingsPanel,
} from './AdminOperationsPanels';

type AdminTab =
  | 'analytics'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'marketing'
  | 'settings'
  | 'reports';

export function AdminDashboard() {
  const {
    authReady,
    hydratingAuth,
    user,
    adminRole,
    loginWithGoogle,
    sendVerificationEmail,
    refreshAuthSession,
    products,
    refreshCatalog,
    showToast,
    navigate,
  } = useMarketplace();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [inquiries, setInquiries] = useState<SupportInquiry[]>([]);
  const [admins, setAdmins] = useState<AdminRole[]>([]);
  const [gateways, setGateways] = useState<PaymentGatewayStatus[]>([]);
  const [couriers, setCouriers] = useState<CourierStatus[]>([]);
  const [seeding, setSeeding] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!adminRole) return;
    const [ordRes, custRes, payRes, invRes, cpnRes, inqRes, admRes, gwRes, shipRes] = await Promise.allSettled([
      adminFetchAllOrders(),
      adminFetchAllCustomers(),
      adminFetchPayments(),
      adminFetchInventoryLogs(),
      adminFetchCoupons(),
      adminFetchInquiries(),
      adminFetchAdmins(),
      fetch('/api/payments/config').then((r) => r.json() as Promise<{ gateways?: PaymentGatewayStatus[] }>),
      fetch('/api/shipping/couriers').then((r) => r.json() as Promise<{ couriers?: CourierStatus[] }>),
    ]);
    if (ordRes.status === 'fulfilled') setOrders(ordRes.value);
    if (custRes.status === 'fulfilled') setCustomers(custRes.value);
    if (payRes.status === 'fulfilled') setPayments(payRes.value);
    if (invRes.status === 'fulfilled') setLogs(invRes.value);
    if (cpnRes.status === 'fulfilled') setCoupons(cpnRes.value);
    if (inqRes.status === 'fulfilled') setInquiries(inqRes.value);
    if (admRes.status === 'fulfilled') setAdmins(admRes.value);
    if (gwRes.status === 'fulfilled' && gwRes.value.gateways) setGateways(gwRes.value.gateways);
    if (shipRes.status === 'fulfilled' && shipRes.value.couriers) setCouriers(shipRes.value.couriers);
  }, [adminRole]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const access = resolveAdminAccessState({
    authReady,
    hydratingAuth,
    user: user ? { uid: user.uid, email: user.email, emailVerified: user.emailVerified } : null,
    adminRole,
  });

  if (access.status === 'loading') {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-slate-500">
        Verifying administrator credentials...
      </div>
    );
  }

  if (access.status === 'signed_out') {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="border border-slate-200 rounded-2xl p-8 bg-white text-center space-y-5">
          <ShieldAlert className="w-10 h-10 text-[#0F2342] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#0F2342]">Administrator Access Required</h1>
          <p className="text-sm text-slate-600">
            Protected console. Sign in with your verified administrator account to manage inventory, orders, and payments.
          </p>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void loginWithGoogle().catch((err) => showToast(err instanceof Error ? err.message : 'Google sign-in failed.', 'error'))}
              className="w-full py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
            >
              Sign In with Google
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-2.5 border border-slate-300 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Sign In with Email &amp; Password
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (access.status === 'needs_verification') {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="border border-slate-200 rounded-2xl p-8 bg-white text-center space-y-5">
          <ShieldAlert className="w-10 h-10 text-[#0F2342] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#0F2342]">Verify Administrator Session</h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-semibold text-slate-900">{access.email}</span> (Super Admin). For database security, please verify your email or sign in with Google to unlock administrator controls.
          </p>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void loginWithGoogle().catch((err) => showToast(err instanceof Error ? err.message : 'Google sign-in failed.', 'error'))}
              className="w-full py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
            >
              Continue with Google (Instant Verified Access)
            </button>
            <button
              type="button"
              onClick={() => void sendVerificationEmail().catch((err) => showToast(err instanceof Error ? err.message : 'Could not send verification email.', 'error'))}
              className="w-full py-2.5 border border-slate-300 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Send Verification Email
            </button>
            <button
              type="button"
              onClick={() => void refreshAuthSession().catch((err) => showToast(err instanceof Error ? err.message : 'Unable to refresh session.', 'error'))}
              className="w-full py-2.5 border border-slate-200 text-xs font-semibold text-[#0F2342] rounded-lg hover:bg-slate-50"
            >
              I&apos;ve Verified — Refresh Access
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (access.status === 'denied') {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="border border-slate-200 rounded-2xl p-8 bg-white text-center space-y-5">
          <ShieldAlert className="w-10 h-10 text-[#0F2342] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#0F2342]">Administrator Access Required</h1>
          <p className="text-sm text-slate-600">
            Protected console. Sign in with your verified administrator account to manage inventory, orders, and payments.
          </p>
          <div className="space-y-3">
            <div className="text-xs text-slate-500">Signed in as {access.email} (Customer Role)</div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full py-2.5 border border-slate-300 text-xs font-semibold rounded-lg"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalSales = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
    .reduce((sum, o) => sum + o.totalPkr, 0);
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const completedOrders = orders.filter((o) => o.status === 'delivered').length;
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;
  const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);
  const bestSellers = [...products].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0)).slice(0, 5);

  const handleSeed = async (replaceExisting: boolean) => {
    setSeeding(true);
    try {
      const res = await adminSeedMarketplaceCatalog(replaceExisting);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast(`Published ${res.productsCount} sample products to Firestore.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seed failed.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'products', label: 'Products & CSV', icon: PackageCheck },
    { id: 'orders', label: 'Orders & Payments', icon: ShoppingCart },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'customers', label: 'Customers & Quotes', icon: Users },
    { id: 'marketing', label: 'Marketing', icon: Megaphone },
    { id: 'settings', label: 'Website & Gateways', icon: Settings },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  ];

  return (
    <div className="min-h-[80vh] bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 border border-slate-200 rounded-xl bg-white p-4 space-y-1">
          <div className="px-3 py-2 border-b border-slate-100 mb-2">
            <div className="text-xs font-semibold text-[#0F2342]">Experts Aesthetic and Services Admin</div>
            <div className="text-[11px] text-slate-500 truncate">
              {access.adminRole.email} · {access.adminRole.role}
            </div>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#0F2342] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Viewport */}
        <main className="lg:col-span-9 space-y-6">
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 rounded-xl p-5 bg-white">
                <div>
                  <h1 className="text-xl font-semibold text-[#0F2342]">Marketplace Analytics</h1>
                  <p className="text-xs text-slate-500">Live Firestore metrics across orders, revenue, and stock.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeed(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2342] text-white text-xs font-semibold rounded-lg hover:bg-[#193561] disabled:opacity-50"
                  >
                    <Database className="w-3.5 h-3.5" />
                    {seeding ? 'Seeding...' : 'Seed 108 Sample Products'}
                  </button>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeed(true)}
                    className="px-4 py-2 border border-slate-300 bg-white text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
                  >
                    Replace All Sample Products
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ['Total Sales', formatPkr(totalSales)],
                  ['Total Orders', String(orders.length)],
                  ['Customers', String(customers.length)],
                  ['Active Products', String(products.length)],
                  ['Pending Orders', String(pendingOrders)],
                  ['Completed Orders', String(completedOrders)],
                  ['Cancelled Orders', String(cancelledOrders)],
                  ['Low-Stock SKUs', String(lowStockProducts.length)],
                ].map(([label, val]) => (
                  <div key={label} className="border border-slate-200 rounded-xl p-4 bg-white">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#0F2342] mt-1">{val}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                  <h2 className="text-sm font-semibold text-[#0F2342]">Best-Selling &amp; Top Reviewed</h2>
                  <div className="divide-y divide-slate-100 text-xs">
                    {bestSellers.map((p) => (
                      <div key={p.id} className="py-2.5 flex justify-between gap-3">
                        <span className="truncate font-medium text-slate-900">{p.name}</span>
                        <span className="font-mono tabular-nums text-[#0F2342] shrink-0">
                          {formatPkr(p.regularPricePkr)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                  <h2 className="text-sm font-semibold text-red-700">Low-Stock Attention</h2>
                  {lowStockProducts.length === 0 ? (
                    <p className="text-xs text-slate-500">All products have healthy inventory.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {lowStockProducts.slice(0, 5).map((p) => (
                        <div key={p.id} className="py-2.5 flex justify-between gap-3">
                          <span className="truncate font-medium text-slate-900">{p.name}</span>
                          <span className="font-mono tabular-nums text-red-600 font-semibold shrink-0">
                            {p.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'products' && <AdminProductsPanel />}
          {tab === 'orders' && <AdminOrdersPanel orders={orders} payments={payments} onRefresh={loadAdminData} />}
          {tab === 'inventory' && <AdminInventoryPanel logs={logs} onRefresh={loadAdminData} />}
          {tab === 'customers' && (
            <AdminCustomersPanel
              customers={customers}
              orders={orders}
              inquiries={inquiries}
              onRefresh={loadAdminData}
            />
          )}
          {tab === 'marketing' && <AdminMarketingPanel coupons={coupons} onRefresh={loadAdminData} />}
          {tab === 'settings' && (
            <AdminSettingsPanel
              gateways={gateways}
              couriers={couriers}
              admins={admins}
              onRefresh={loadAdminData}
            />
          )}
          {tab === 'reports' && <AdminReportsPanel orders={orders} />}
        </main>
      </div>
    </div>
  );
}
