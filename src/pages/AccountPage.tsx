import React, { useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Plus, Printer, Trash2, User } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatPkr, PAKISTAN_CITIES, PAKISTAN_PROVINCES } from '../lib/pakistan';
import {
  cancelCustomerOrder,
  deleteUserAddress,
  fetchUserAddresses,
  fetchUserOrders,
  saveUserAddress,
  updateUserProfile,
} from '../services/firestoreService';
import type { Address, Order } from '../types/marketplace';

export function AccountPage() {
  const { user, userProfile, adminRole, logout, navigate, showToast, authReady } = useMarketplace();

  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const [profileForm, setProfileForm] = useState({
    fullName: userProfile?.fullName || '',
    phone: userProfile?.phone || '',
    defaultCity: userProfile?.defaultCity || 'Lahore',
  });

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: userProfile?.fullName || '',
    phone: userProfile?.phone || '',
    city: 'Lahore',
    province: 'Punjab',
    streetAddress: '',
    postalCode: '',
    isDefault: true,
  });

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setProfileForm({
      fullName: userProfile?.fullName || user.displayName || '',
      phone: userProfile?.phone || '',
      defaultCity: userProfile?.defaultCity || 'Lahore',
    });
    void fetchUserOrders(user.uid).then(setOrders).catch(() => undefined);
    void fetchUserAddresses(user.uid).then(setAddresses).catch(() => undefined);
  }, [authReady, user, userProfile, navigate]);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateUserProfile(user.uid, profileForm);
      showToast('Personal information updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `addr_${Date.now()}`;
    try {
      await saveUserAddress(user.uid, {
        id,
        userId: user.uid,
        label: addrForm.label.trim(),
        recipientName: addrForm.recipientName.trim(),
        phone: addrForm.phone.trim(),
        city: addrForm.city,
        province: addrForm.province,
        streetAddress: addrForm.streetAddress.trim(),
        postalCode: addrForm.postalCode.trim() || undefined,
        isDefault: addrForm.isDefault,
      });
      setAddresses(await fetchUserAddresses(user.uid));
      setAddrForm((f) => ({ ...f, streetAddress: '', postalCode: '' }));
      showToast('Address saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save address.', 'error');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      await deleteUserAddress(user.uid, addressId);
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
      showToast('Address removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete address.', 'error');
    }
  };

  const handleCancelOrder = async (order: Order) => {
    try {
      await cancelCustomerOrder(order.id, order.orderNumber);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: 'cancelled' } : o)));
      showToast(`Order ${order.orderNumber} cancelled.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="border-b border-slate-200 pb-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {adminRole ? `Administrator Portal (${adminRole.role})` : 'Customer Portal'} · {user.email}
          </div>
          <h1 className="font-display text-4xl font-semibold text-[#0F2342]">
            {profileForm.fullName || 'My Account'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {adminRole && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 bg-[#0F2342] text-white text-xs font-semibold rounded-lg"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout().then(() => navigate('/'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-4 mb-8 overflow-x-auto">
        {[
          { id: 'orders', label: 'Order History & Invoices', icon: Package },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'profile', label: 'Personal Information', icon: User },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap ${
                tab === t.id ? 'bg-[#0F2342] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'orders' && (
        <div className="space-y-6">
          {invoiceOrder && (
            <div className="border-2 border-[#0F2342] rounded-xl p-6 bg-white space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="font-display text-2xl font-bold text-[#0F2342]">Experts Aesthetic and Services — Official Invoice</div>
                  <div className="text-xs font-mono text-slate-500">Order #{invoiceOrder.orderNumber}</div>
                </div>
                <div className="no-print flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F2342] text-white text-xs font-semibold rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print / Save PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(null)}
                    className="px-3 py-1.5 border border-slate-300 text-xs rounded-lg"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-500">Billed / Shipped To</div>
                  <div className="font-semibold text-slate-900">{invoiceOrder.customerName}</div>
                  <div>{invoiceOrder.shippingAddress.streetAddress}, {invoiceOrder.shippingAddress.city}</div>
                  <div>{invoiceOrder.customerPhone}</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500">Payment &amp; Fulfillment</div>
                  <div className="font-semibold">{invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})</div>
                  <div>Courier: {invoiceOrder.courierName || 'Pending Assignment'}</div>
                  {invoiceOrder.trackingNumber && <div className="font-mono">CN: {invoiceOrder.trackingNumber}</div>}
                </div>
              </div>
              <table className="w-full text-xs border-t border-slate-200">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 text-left">Item</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Unit Price</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoiceOrder.items.map((i, idx) => (
                    <tr key={idx}>
                      <td className="py-2">{i.name}</td>
                      <td className="py-2 text-right font-mono tabular-nums">{i.quantity}</td>
                      <td className="py-2 text-right font-mono tabular-nums">{formatPkr(i.unitPricePkr)}</td>
                      <td className="py-2 text-right font-mono tabular-nums">{formatPkr(i.unitPricePkr * i.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-right text-sm font-bold text-[#0F2342] font-mono tabular-nums border-t border-slate-200 pt-3">
                Total Paid / Payable: {formatPkr(invoiceOrder.totalPkr)}
              </div>
            </div>
          )}

          {orders.length === 0 ? (
            <div className="border border-slate-200 rounded-xl p-10 text-center bg-slate-50">
              <p className="text-sm text-slate-600 mb-4">You have not placed any orders yet.</p>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
                    <div>
                      <div className="text-sm font-bold text-[#0F2342] font-mono">{order.orderNumber}</div>
                      <div className="text-xs text-slate-500">
                        {order.shippingAddress.city} · {order.paymentMethod} ({order.paymentStatus})
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase text-slate-700">{order.status}</span>
                      <span className="text-sm font-bold text-[#0F2342] font-mono tabular-nums">
                        {formatPkr(order.totalPkr)}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600">
                    {order.items.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/track-order?order=${order.orderNumber}`)}
                      className="px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                    >
                      Track Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                    >
                      Download Invoice
                    </button>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order)}
                        className="px-3 py-1.5 border border-red-200 text-red-700 text-xs font-semibold rounded-lg hover:bg-red-50"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {addresses.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 bg-slate-50 text-sm text-slate-600">
                No saved addresses yet. Add your home or clinic address on the right.
              </div>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="border border-slate-200 rounded-xl p-5 bg-white flex justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {addr.label} · {addr.recipientName}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {addr.streetAddress}, {addr.city}, {addr.province}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{addr.phone}</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete address"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    className="p-2 text-slate-400 hover:text-red-600 self-start"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddAddress} className="lg:col-span-5 border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-3">
            <h2 className="text-base font-semibold text-[#0F2342] flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Add New Address</span>
            </h2>
            <input
              type="text"
              required
              value={addrForm.label}
              onChange={(e) => setAddrForm((f) => ({ ...f, label: e.target.value }))}
              placeholder="Label (Home, Clinic)"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={addrForm.recipientName}
              onChange={(e) => setAddrForm((f) => ({ ...f, recipientName: e.target.value }))}
              placeholder="Recipient Name"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              value={addrForm.phone}
              onChange={(e) => setAddrForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="0300-1234567"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={addrForm.city}
                onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))}
                className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={addrForm.province}
                onChange={(e) => setAddrForm((f) => ({ ...f, province: e.target.value }))}
                className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                {PAKISTAN_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              minLength={5}
              value={addrForm.streetAddress}
              onChange={(e) => setAddrForm((f) => ({ ...f, streetAddress: e.target.value }))}
              placeholder="Complete street address"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg border border-slate-200 rounded-xl p-6 bg-white space-y-4">
          <h2 className="text-lg font-semibold text-[#0F2342]">Personal Information</h2>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.fullName}
              onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Phone Number</label>
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Default City</label>
            <select
              value={profileForm.defaultCity}
              onChange={(e) => setProfileForm((f) => ({ ...f, defaultCity: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
          >
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
}
