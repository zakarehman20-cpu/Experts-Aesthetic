import React, { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { auth } from '../../lib/firebase';
import { formatPkr } from '../../lib/pakistan';
import {
  adminAdjustStock,
  adminDeleteCoupon,
  adminSaveAdminRole,
  adminSaveBanner,
  adminSaveCoupon,
  adminSaveWebsiteSettings,
  adminUpdateCustomerStatus,
} from '../../services/firestoreService';
import type {
  AdminRole,
  CourierStatus,
  Coupon,
  InventoryLog,
  Order,
  PaymentGatewayStatus,
  SupportInquiry,
  UserProfile,
} from '../../types/marketplace';

export function AdminInventoryPanel({
  logs,
  onRefresh,
}: {
  logs: InventoryLog[];
  onRefresh: () => Promise<void>;
}) {
  const { products, user, refreshCatalog, showToast } = useMarketplace();
  const [adjustProductId, setAdjustProductId] = useState(products[0]?.id || '');
  const [delta, setDelta] = useState('10');
  const [changeType, setChangeType] = useState<InventoryLog['changeType']>('restock');
  const [note, setNote] = useState('Supplier purchase restock');

  const lowStock = products.filter((p) => p.stock <= p.lowStockThreshold);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === adjustProductId);
    if (!prod || !user) return;
    try {
      await adminAdjustStock({
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        delta: Number(delta),
        changeType,
        note,
        actorId: user.uid,
      });
      await Promise.all([refreshCatalog(), onRefresh()]);
      showToast(`Stock updated for ${prod.name}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stock adjustment failed.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleAdjust} className="lg:col-span-5 border border-slate-200 rounded-xl p-6 bg-white space-y-4">
          <h3 className="text-base font-semibold text-[#0F2342]">Stock Purchase &amp; Adjustment</h3>
          <select
            value={adjustProductId}
            onChange={(e) => setAdjustProductId(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Stock: {p.stock})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={changeType}
              onChange={(e) => setChangeType(e.target.value as InventoryLog['changeType'])}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              <option value="restock">Purchase Restock (+)</option>
              <option value="adjustment">Manual Adjustment (+/-)</option>
              <option value="return">Customer Return (+)</option>
            </select>
            <input
              type="number"
              required
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <input
            type="text"
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Supplier invoice # or adjustment reason"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
          <button type="submit" className="w-full py-2.5 bg-[#0F2342] text-white text-xs font-semibold rounded-lg">
            Record Stock Movement
          </button>
        </form>

        <div className="lg:col-span-7 border border-slate-200 rounded-xl p-6 bg-white space-y-3">
          <h3 className="text-base font-semibold text-red-700">Low-Stock Alerts ({lowStock.length})</h3>
          {lowStock.length === 0 ? (
            <p className="text-xs text-slate-500">All products are above their low-stock thresholds.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {lowStock.map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{p.name}</div>
                    <div className="font-mono text-slate-500">{p.sku}</div>
                  </div>
                  <div className="font-mono text-red-600 font-bold">
                    {p.stock} / min {p.lowStockThreshold}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl bg-white overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 text-sm font-semibold text-[#0F2342]">
          Recent Inventory &amp; Purchase Ledger
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="p-3 text-left">Product</th>
              <th className="p-3 text-left">Type</th>
              <th className="p-3 text-right">Delta</th>
              <th className="p-3 text-right">New Stock</th>
              <th className="p-3 text-left">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-medium">{l.productName}</td>
                <td className="p-3 capitalize">{l.changeType.replace('_', ' ')}</td>
                <td className="p-3 text-right font-mono tabular-nums">
                  {l.delta > 0 ? `+${l.delta}` : l.delta}
                </td>
                <td className="p-3 text-right font-mono tabular-nums">{l.newStock}</td>
                <td className="p-3 text-slate-500">{l.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
  orders,
  inquiries,
  onRefresh,
}: {
  customers: UserProfile[];
  orders: Order[];
  inquiries: SupportInquiry[];
  onRefresh: () => Promise<void>;
}) {
  const { showToast } = useMarketplace();

  const toggleStatus = async (c: UserProfile) => {
    const next = c.status === 'active' ? 'suspended' : 'active';
    try {
      await adminUpdateCustomerStatus(c.uid, next);
      await onRefresh();
      showToast(`Customer account marked ${next}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="border border-slate-200 rounded-xl bg-white overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 text-sm font-semibold text-[#0F2342]">
          Registered Customers ({customers.length})
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">City / Phone</th>
              <th className="p-3 text-right">Orders</th>
              <th className="p-3 text-right">Lifetime Spend</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => {
              const custOrders = orders.filter((o) => o.userId === c.uid);
              const spend = custOrders.reduce((s, o) => s + o.totalPkr, 0);
              return (
                <tr key={c.uid}>
                  <td className="p-3">
                    <div className="font-semibold text-slate-900">{c.fullName}</div>
                    <div className="text-slate-500">{c.email}</div>
                  </td>
                  <td className="p-3 text-slate-600">
                    {c.defaultCity || '—'} · {c.phone || '—'}
                  </td>
                  <td className="p-3 text-right font-mono tabular-nums">{custOrders.length}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatPkr(spend)}</td>
                  <td className="p-3 capitalize">{c.status}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => void toggleStatus(c)}
                      className="px-3 py-1 border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      {c.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border border-slate-200 rounded-xl bg-white overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 text-sm font-semibold text-[#0F2342]">
          Equipment Quotes &amp; Support Inquiries ({inquiries.length})
        </div>
        <div className="divide-y divide-slate-100">
          {inquiries.map((inq) => (
            <div key={inq.id} className="p-4 text-xs space-y-1">
              <div className="flex justify-between font-semibold text-slate-900">
                <span>{inq.subject}</span>
                <span>{inq.city}</span>
              </div>
              <div className="text-slate-600">{inq.message}</div>
              <div className="text-slate-400">
                {inq.name} · {inq.email} · {inq.phone}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminMarketingPanel({
  coupons,
  onRefresh,
}: {
  coupons: Coupon[];
  onRefresh: () => Promise<void>;
}) {
  const { banners, refreshCatalog, showToast } = useMarketplace();
  const [couponForm, setCouponForm] = useState({
    code: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: '10',
    minOrderPkr: '3000',
  });

  const heroBanner = banners.find((b) => b.placement === 'hero') || banners[0];
  const [bannerTitle, setBannerTitle] = useState(heroBanner?.title || '');
  const [bannerSub, setBannerSub] = useState(heroBanner?.subtitle || '');

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponForm.code.trim().toUpperCase();
    if (!code) return;
    try {
      await adminSaveCoupon({
        id: `coupon_${code.toLowerCase()}`,
        code,
        type: couponForm.type,
        value: Number(couponForm.value),
        minOrderPkr: Number(couponForm.minOrderPkr),
        active: true,
        usageCount: 0,
      });
      setCouponForm({ code: '', type: 'percentage', value: '10', minOrderPkr: '3000' });
      await onRefresh();
      showToast(`Coupon ${code} saved.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Coupon save failed.', 'error');
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroBanner) return;
    try {
      await adminSaveBanner({
        ...heroBanner,
        title: bannerTitle,
        subtitle: bannerSub,
      });
      await refreshCatalog();
      showToast('Homepage hero banner updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Banner update failed.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-6 space-y-6">
        <form onSubmit={handleSaveCoupon} className="border border-slate-200 rounded-xl p-6 bg-white space-y-3">
          <h3 className="text-base font-semibold text-[#0F2342]">Create Discount Coupon</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={couponForm.code}
              onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="EID20"
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs uppercase font-mono"
            />
            <select
              value={couponForm.type}
              onChange={(e) => setCouponForm((f) => ({ ...f, type: e.target.value as 'percentage' | 'fixed' }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed PKR</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={couponForm.value}
              onChange={(e) => setCouponForm((f) => ({ ...f, value: e.target.value }))}
              placeholder="Value"
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
            <input
              type="number"
              required
              min={0}
              value={couponForm.minOrderPkr}
              onChange={(e) => setCouponForm((f) => ({ ...f, minOrderPkr: e.target.value }))}
              placeholder="Min Order PKR"
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2342] text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            Save Coupon
          </button>
        </form>

        <div className="border border-slate-200 rounded-xl bg-white divide-y divide-slate-100">
          {coupons.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-mono font-bold text-[#0F2342]">{c.code}</div>
                <div className="text-slate-500">
                  {c.type === 'percentage' ? `${c.value}% off` : formatPkr(c.value)} · Min {formatPkr(c.minOrderPkr)} · Used {c.usageCount}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void adminDeleteCoupon(c.id).then(onRefresh)}
                className="text-slate-400 hover:text-red-600 p-1.5"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSaveBanner} className="lg:col-span-6 border border-slate-200 rounded-xl p-6 bg-white space-y-4 h-fit">
        <h3 className="text-base font-semibold text-[#0F2342]">Homepage Hero Banner</h3>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline</label>
          <input
            type="text"
            required
            value={bannerTitle}
            onChange={(e) => setBannerTitle(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subtitle</label>
          <textarea
            rows={3}
            value={bannerSub}
            onChange={(e) => setBannerSub(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="px-5 py-2.5 bg-[#0F2342] text-white text-xs font-semibold rounded-lg">
          Update Homepage Banner
        </button>
      </form>
    </div>
  );
}

export function AdminSettingsPanel({
  gateways,
  couriers,
  admins,
  onRefresh,
}: {
  gateways: PaymentGatewayStatus[];
  couriers: CourierStatus[];
  admins: AdminRole[];
  onRefresh: () => Promise<void>;
}) {
  const { settings, refreshCatalog, showToast } = useMarketplace();
  const [form, setForm] = useState({ ...settings });
  const [staffUid, setStaffUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<AdminRole['role']>('staff');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveWebsiteSettings({
        ...form,
        freeShippingThresholdPkr: Number(form.freeShippingThresholdPkr),
        flatShippingPkr: Number(form.flatShippingPkr),
      });
      await refreshCatalog();
      showToast('Website, WhatsApp, and shipping settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffUid.trim() || !staffEmail.trim()) return;
    try {
      await adminSaveAdminRole({
        uid: staffUid.trim(),
        email: staffEmail.trim(),
        role: staffRole,
        permissions: staffRole === 'super_admin' ? ['all'] : ['orders', 'products', 'inventory'],
        active: true,
      });
      setStaffUid('');
      setStaffEmail('');
      await onRefresh();
      showToast('Admin / Staff role added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save role.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
        <h3 className="text-base font-semibold text-[#0F2342]">Storefront, WhatsApp, Shipping &amp; SEO Settings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Store Name</label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Editable WhatsApp Number</label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Support Email</label>
            <input
              type="email"
              value={form.supportEmail || ''}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Free Shipping Threshold (PKR)</label>
            <input
              type="number"
              value={form.freeShippingThresholdPkr}
              onChange={(e) => setForm({ ...form, freeShippingThresholdPkr: Number(e.target.value) })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Default Flat Shipping (PKR)</label>
            <input
              type="number"
              value={form.flatShippingPkr}
              onChange={(e) => setForm({ ...form, flatShippingPkr: Number(e.target.value) })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Google Analytics ID</label>
            <input
              type="text"
              value={form.googleAnalyticsId || ''}
              onChange={(e) => setForm({ ...form, googleAnalyticsId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">About Us Content</label>
          <textarea
            rows={3}
            value={form.aboutUsContent || ''}
            onChange={(e) => setForm({ ...form, aboutUsContent: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form.urduLabelsEnabled)}
            onChange={(e) => setForm({ ...form, urduLabelsEnabled: e.target.checked })}
          />
          Enable optional Urdu navigation toggle in header
        </label>
        <div>
          <button type="submit" className="px-5 py-2.5 bg-[#0F2342] text-white text-xs font-semibold rounded-lg">
            Save Website Settings
          </button>
        </div>
      </form>

      {/* Payment & Courier Integration Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-3">
          <h3 className="text-sm font-semibold text-[#0F2342]">Pakistan Payment Gateways</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {gateways.map((gw) => (
              <div key={gw.method} className="py-2.5 flex justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900">{gw.label}</div>
                  {!gw.configured && (
                    <div className="text-[11px] text-slate-500 font-mono">
                      Required env: {gw.requiredEnvVars.join(', ')}
                    </div>
                  )}
                </div>
                <span className={gw.configured ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                  {gw.mode}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-3">
          <h3 className="text-sm font-semibold text-[#0F2342]">Pakistan Courier APIs</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {couriers.map((c) => (
              <div key={c.courier} className="py-2.5 flex justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900">{c.courier}</div>
                  {!c.configured && (
                    <div className="text-[11px] text-slate-500 font-mono">
                      Env: {c.requiredEnvVars.join(', ')}
                    </div>
                  )}
                </div>
                <span className={c.configured ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {c.configured ? 'API Connected' : 'Manual CN Mode'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RBAC Team Roles */}
      <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
        <h3 className="text-sm font-semibold text-[#0F2342]">Administrator &amp; Staff RBAC</h3>
        <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={staffUid}
            onChange={(e) => setStaffUid(e.target.value)}
            placeholder="Firebase User UID"
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
          />
          <input
            type="email"
            required
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            placeholder="Staff Email"
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
          <select
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value as AdminRole['role'])}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-[#0F2342] text-white text-xs font-semibold rounded-lg">
            Assign Role
          </button>
        </form>
        <div className="text-xs text-slate-600 space-y-1">
          {admins.map((a) => (
            <div key={a.uid} className="flex justify-between py-1 border-b border-slate-100">
              <span>{a.email} ({a.uid})</span>
              <span className="font-mono uppercase">{a.role}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminReportsPanel({ orders }: { orders: Order[] }) {
  const { products, showToast } = useMarketplace();

  const nonCancelled = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
  const totalRevenue = nonCancelled.reduce((s, o) => s + o.totalPkr, 0);
  const inventoryValuation = products.reduce((s, p) => s + p.regularPricePkr * p.stock, 0);

  const exportCsv = async (filename: string, rows: Array<Record<string, unknown>>) => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/reports/export-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ filename, rows }),
      });
      if (!res.ok) throw new Error('Report export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-slate-200 rounded-xl p-5 bg-white">
          <div className="text-xs text-slate-500">Gross Recognized Revenue</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2342] mt-1">
            {formatPkr(totalRevenue)}
          </div>
        </div>
        <div className="border border-slate-200 rounded-xl p-5 bg-white">
          <div className="text-xs text-slate-500">Fulfillable Orders</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2342] mt-1">
            {nonCancelled.length}
          </div>
        </div>
        <div className="border border-slate-200 rounded-xl p-5 bg-white">
          <div className="text-xs text-slate-500">Retail Inventory Valuation</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2342] mt-1">
            {formatPkr(inventoryValuation)}
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
        <h3 className="text-base font-semibold text-[#0F2342]">Export Excel / CSV Reports</h3>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              void exportCsv(
                'sales_orders_report',
                orders.map((o) => ({
                  orderNumber: o.orderNumber,
                  customerName: o.customerName,
                  city: o.shippingAddress.city,
                  paymentMethod: o.paymentMethod,
                  paymentStatus: o.paymentStatus,
                  status: o.status,
                  subtotalPkr: o.subtotalPkr,
                  discountPkr: o.discountPkr,
                  shippingFeePkr: o.shippingFeePkr,
                  totalPkr: o.totalPkr,
                }))
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Export Sales &amp; Orders Report
          </button>

          <button
            type="button"
            onClick={() =>
              void exportCsv(
                'product_performance_report',
                products.map((p) => ({
                  sku: p.sku,
                  name: p.name,
                  category: p.categoryName,
                  regularPricePkr: p.regularPricePkr,
                  stock: p.stock,
                  ratingAvg: p.ratingAvg,
                  reviewCount: p.reviewCount,
                }))
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Export Product &amp; Inventory Report
          </button>
        </div>
      </div>
    </div>
  );
}
