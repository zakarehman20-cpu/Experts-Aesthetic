import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Printer, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatPkr, PAKISTAN_CITIES, PAKISTAN_PROVINCES } from '../lib/pakistan';
import { createMarketplaceOrder, fetchUserAddresses } from '../services/firestoreService';
import type { Address, CourierName, Order, PaymentGatewayStatus, PaymentMethod } from '../types/marketplace';

interface VerifiedSummary {
  verified: boolean;
  subtotalPkr: number;
  discountPkr: number;
  appliedCoupon?: string;
  shippingFeePkr: number;
  isFreeShipping: boolean;
  estimatedDays: string;
  totalPkr: number;
  integritySignature: string;
}

export function CheckoutPage() {
  const {
    cart,
    user,
    userProfile,
    appliedCouponCode,
    setAppliedCouponCode,
    clearCart,
    settings,
    navigate,
    showToast,
    refreshCatalog,
  } = useMarketplace();

  const [checkoutMode, setCheckoutMode] = useState<'registered' | 'guest'>(user ? 'registered' : 'guest');
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [gateways, setGateways] = useState<PaymentGatewayStatus[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<PaymentMethod>('COD');
  const [preferredCourier, setPreferredCourier] = useState<CourierName>('TCS');
  const [sameBilling, setSameBilling] = useState(true);

  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [recipientName, setRecipientName] = useState(userProfile?.fullName || user?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [city, setCity] = useState(userProfile?.defaultCity || 'Lahore');
  const [province, setProvince] = useState('Punjab');
  const [streetAddress, setStreetAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [billingName, setBillingName] = useState('');
  const [billingPhone, setBillingPhone] = useState('');
  const [billingCity, setBillingCity] = useState('Lahore');
  const [billingStreet, setBillingStreet] = useState('');

  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [bankRef, setBankRef] = useState('');
  const [bankName, setBankName] = useState('Meezan Bank');
  const [notes, setNotes] = useState('');

  const [verifiedSummary, setVerifiedSummary] = useState<VerifiedSummary | null>(null);
  const [verifyError, setVerifyError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{
    orderNumber: string;
    totalPkr: number;
    paymentMethod: PaymentMethod;
    city: string;
    items: typeof cart;
    customerName: string;
    streetAddress: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setCheckoutMode('registered');
      setCustomerEmail(user.email || '');
      setRecipientName((prev) => prev || userProfile?.fullName || user.displayName || '');
      setPhone((prev) => prev || userProfile?.phone || '');
      void fetchUserAddresses(user.uid)
        .then((list) => {
          setSavedAddresses(list);
          const def = list.find((a) => a.isDefault) || list[0];
          if (def) {
            setRecipientName(def.recipientName);
            setPhone(def.phone);
            setCity(def.city);
            if (def.province) setProvince(def.province);
            setStreetAddress(def.streetAddress);
            if (def.postalCode) setPostalCode(def.postalCode);
          }
        })
        .catch(() => undefined);
    }
  }, [user, userProfile]);

  useEffect(() => {
    void fetch('/api/payments/config')
      .then((r) => r.json())
      .then((data: { gateways?: PaymentGatewayStatus[] }) => {
        if (data.gateways) setGateways(data.gateways);
      })
      .catch(() => undefined);
  }, []);

  const verifyOrderWithServer = async (targetCity: string, targetCoupon: string) => {
    if (cart.length === 0) return;
    setVerifyError('');
    try {
      const res = await fetch('/api/checkout/verify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: targetCity,
          couponCode: targetCoupon || undefined,
          items: cart.map((i) => ({
            productId: i.productId,
            variationName: i.variationName,
            quantity: i.quantity,
          })),
        }),
      });
      const data = (await res.json()) as VerifiedSummary & { error?: string };
      if (!res.ok) {
        setVerifyError(data.error || 'Could not verify order pricing.');
        setVerifiedSummary(null);
        return;
      }
      setVerifiedSummary(data);
    } catch {
      setVerifyError('Unable to reach server price verification.');
    }
  };

  useEffect(() => {
    void verifyOrderWithServer(city, appliedCouponCode);
  }, [city, appliedCouponCode, cart]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    setAppliedCouponCode(code);
    await verifyOrderWithServer(city, code);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!verifiedSummary?.verified) {
      showToast(verifyError || 'Please wait for server price verification.', 'error');
      return;
    }

    const activeGateway = gateways.find((g) => g.method === selectedGateway);
    if (activeGateway && !activeGateway.configured) {
      showToast(`${activeGateway.label} merchant credentials are not configured on the server.`, 'error');
      return;
    }

    if ((selectedGateway === 'BANK_TRANSFER' || selectedGateway === 'RAAST') && !bankRef.trim()) {
      showToast('Please enter your IBFT / Raast transaction reference number.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const orderNumber = `DV-${Date.now().toString().slice(-6)}`;
      const isGuest = !user || checkoutMode === 'guest';

      const shippingAddress: Order['shippingAddress'] = {
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        city,
        province,
        streetAddress: streetAddress.trim(),
        postalCode: postalCode.trim() || undefined,
      };

      const billingAddress: Order['billingAddress'] = sameBilling
        ? shippingAddress
        : {
            recipientName: billingName.trim() || recipientName.trim(),
            phone: billingPhone.trim() || phone.trim(),
            city: billingCity,
            streetAddress: billingStreet.trim() || streetAddress.trim(),
          };

      // If official online gateway is configured, create real gateway session first
      if (selectedGateway === 'JAZZCASH' || selectedGateway === 'EASYPAISA' || selectedGateway === 'CARD') {
        const endpoint =
          selectedGateway === 'JAZZCASH'
            ? '/api/payments/jazzcash/create-session'
            : selectedGateway === 'EASYPAISA'
            ? '/api/payments/easypaisa/create-session'
            : '/api/payments/card/create-session';

        const gwRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber,
            amountPkr: verifiedSummary.totalPkr,
            customerEmail: customerEmail.trim(),
            customerMobile: phone.trim(),
          }),
        });
        const gwData = (await gwRes.json()) as {
          configured?: boolean;
          message?: string;
          redirectUrl?: string;
        };
        if (!gwRes.ok || !gwData.configured) {
          showToast(gwData.message || 'Payment gateway is not configured.', 'error');
          setSubmitting(false);
          return;
        }
      }

      await createMarketplaceOrder({
        orderId,
        orderNumber,
        userId: isGuest ? 'guest' : user.uid,
        isGuest,
        customerEmail: customerEmail.trim(),
        customerName: recipientName.trim(),
        customerPhone: phone.trim(),
        shippingAddress,
        billingAddress,
        items: cart,
        subtotalPkr: verifiedSummary.subtotalPkr,
        discountPkr: verifiedSummary.discountPkr,
        shippingFeePkr: verifiedSummary.shippingFeePkr,
        totalPkr: verifiedSummary.totalPkr,
        couponCode: verifiedSummary.appliedCoupon,
        paymentMethod: selectedGateway,
        paymentReference: bankRef.trim() || undefined,
        bankName: selectedGateway === 'BANK_TRANSFER' ? bankName : undefined,
        notes: notes.trim() || undefined,
        courierName: preferredCourier,
      });

      const snapshotItems = [...cart];
      clearCart();
      await refreshCatalog();

      setCompletedOrder({
        orderNumber,
        totalPkr: verifiedSummary.totalPkr,
        paymentMethod: selectedGateway,
        city,
        items: snapshotItems,
        customerName: recipientName.trim(),
        streetAddress: streetAddress.trim(),
      });
      showToast(`Order ${orderNumber} placed successfully.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="border border-slate-200 rounded-2xl p-8 bg-white space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <div className="inline-flex items-center gap-2 text-emerald-700 text-sm font-semibold mb-2">
                <CheckCircle2 className="w-5 h-5" />
                <span>Order Confirmed</span>
              </div>
              <h1 className="font-display text-3xl font-semibold text-[#0F2342]">
                Order #{completedOrder.orderNumber}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Preparing for dispatch to {completedOrder.city} via {preferredCourier}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Customer</div>
              <div className="font-medium text-slate-900">{completedOrder.customerName}</div>
              <div className="text-xs text-slate-600 mt-0.5">
                {completedOrder.streetAddress}, {completedOrder.city}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Payment Method</div>
              <div className="font-medium text-slate-900">{completedOrder.paymentMethod}</div>
              <div className="text-base font-bold text-[#0F2342] font-mono tabular-nums mt-1">
                {formatPkr(completedOrder.totalPkr)}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2">
            {completedOrder.items.map((i) => (
              <div key={`${i.productId}_${i.variationName || ''}`} className="flex justify-between text-sm">
                <span className="text-slate-700">
                  {i.name} × {i.quantity}
                </span>
                <span className="font-mono tabular-nums font-medium">
                  {formatPkr(i.unitPricePkr * i.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="no-print flex flex-wrap gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => navigate(`/track-order?order=${completedOrder.orderNumber}`)}
              className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
            >
              Track This Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="px-5 py-2.5 border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#0F2342] mb-3">Your Checkout Bag is Empty</h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="px-6 py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-slate-200 pb-5 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold text-[#0F2342]">Pakistan Checkout</h1>
          <p className="text-sm text-slate-600 mt-1">
            Server-verified PKR pricing · Insured TCS, Leopards &amp; M&amp;P dispatch
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Lock className="w-4 h-4 text-[#0F2342]" />
          <span>Protected Checkout</span>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Customer Mode Switch */}
          {!user && (
            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-900">Guest Checkout Active</div>
                <div className="text-xs text-slate-600">
                  Sign in for saved addresses, instant stock lock, and order history.
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-4 py-2 bg-white border border-slate-300 text-xs font-semibold text-[#0F2342] rounded-lg hover:bg-slate-100 whitespace-nowrap"
              >
                Sign In / Register
              </button>
            </div>
          )}

          {/* Saved Address Quick Picker */}
          {user && savedAddresses.length > 0 && (
            <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
              <div className="text-sm font-semibold text-[#0F2342]">Select Saved Pakistan Address</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setRecipientName(addr.recipientName);
                      setPhone(addr.phone);
                      setCity(addr.city);
                      if (addr.province) setProvince(addr.province);
                      setStreetAddress(addr.streetAddress);
                      setPostalCode(addr.postalCode || '');
                    }}
                    className="text-left p-3 border border-slate-200 rounded-lg hover:border-[#0F2342] text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-900">{addr.label} · {addr.city}</div>
                    <div className="text-slate-600 truncate">{addr.streetAddress}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Information */}
          <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
            <h2 className="text-lg font-semibold text-[#0F2342]">1. Shipping &amp; Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Mobile / WhatsApp (Pakistan)</label>
                <input
                  type="tel"
                  required
                  minLength={7}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCity(nextCity);
                    const found = PAKISTAN_CITIES.find((c) => c.name === nextCity);
                    if (found) setProvince(found.province);
                  }}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Province / Territory</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {PAKISTAN_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Postal Code (Optional)</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="54000"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Complete Street Address / Clinic Suite</label>
              <input
                type="text"
                required
                minLength={5}
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="House / Clinic No, Street, Sector / Phase, Landmark"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameBilling}
                  onChange={(e) => setSameBilling(e.target.checked)}
                  className="rounded border-slate-300 accent-[#0F2342]"
                />
                <span>Billing address is the same as shipping address</span>
              </label>
            </div>

            {!sameBilling && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={billingName}
                  onChange={(e) => setBillingName(e.target.value)}
                  placeholder="Billing Recipient / Clinic Name"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="tel"
                  required
                  value={billingPhone}
                  onChange={(e) => setBillingPhone(e.target.value)}
                  placeholder="Billing Phone"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={billingCity}
                  onChange={(e) => setBillingCity(e.target.value)}
                  placeholder="Billing City"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={billingStreet}
                  onChange={(e) => setBillingStreet(e.target.value)}
                  placeholder="Billing Street Address"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          {/* Courier Preference */}
          <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
            <h2 className="text-lg font-semibold text-[#0F2342]">2. Preferred Pakistan Courier</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(['TCS', 'Leopards', 'M&P', 'Self Delivery'] as CourierName[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPreferredCourier(c)}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                    preferredCourier === c
                      ? 'border-[#0F2342] bg-[#0F2342] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
            <h2 className="text-lg font-semibold text-[#0F2342]">3. Payment Method (PKR)</h2>
            <div className="space-y-3">
              {gateways.map((gw) => (
                <label
                  key={gw.method}
                  className={`block border rounded-xl p-4 cursor-pointer transition-colors ${
                    selectedGateway === gw.method
                      ? 'border-[#0F2342] bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  } ${!gw.configured ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={gw.method}
                        disabled={!gw.configured}
                        checked={selectedGateway === gw.method}
                        onChange={() => setSelectedGateway(gw.method)}
                        className="mt-1 accent-[#0F2342]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{gw.label}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{gw.description}</div>
                        {!gw.configured && (
                          <div className="text-[11px] text-amber-700 mt-1">
                            Disabled until merchant credentials are set ({gw.requiredEnvVars.join(', ')})
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0 uppercase">{gw.mode}</span>
                  </div>
                </label>
              ))}
            </div>

            {selectedGateway === 'BANK_TRANSFER' && (
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <div className="text-xs font-semibold text-[#0F2342]">Official Pakistan Bank Account (IBFT)</div>
                <div className="text-xs text-slate-700 space-y-0.5 font-mono">
                  <div>Bank: {settings.bankTransferDetails?.bankName || 'Meezan Bank Limited'}</div>
                  <div>Title: {settings.bankTransferDetails?.accountTitle || 'Experts Aesthetic and Services Pvt Ltd'}</div>
                  <div>Account: {settings.bankTransferDetails?.accountNumber || '0214-0108459201'}</div>
                  <div>IBAN: {settings.bankTransferDetails?.iban || 'PK42MEZN0002140108459201'}</div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Sender Bank Name (e.g., HBL, Meezan)"
                    className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={bankRef}
                    onChange={(e) => setBankRef(e.target.value)}
                    placeholder="IBFT / Transaction Reference ID"
                    className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Order Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions or clinic hours"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Verified Summary Column */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#0F2342]">Verified Order Summary</h2>
            <ShieldCheck className="w-5 h-5 text-[#0F2342]" />
          </div>

          <div className="divide-y divide-slate-200 max-h-64 overflow-y-auto">
            {cart.map((item) => (
              <div key={`${item.productId}_${item.variationName || ''}`} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">{item.name}</div>
                  <div className="text-xs text-slate-500">
                    Qty {item.quantity} {item.variationName ? `· ${item.variationName}` : ''}
                  </div>
                </div>
                <div className="font-mono tabular-nums font-medium whitespace-nowrap">
                  {formatPkr(item.unitPricePkr * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon code"
              className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2 bg-white border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-100"
            >
              Apply
            </button>
          </div>

          {verifyError && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{verifyError}</span>
            </div>
          )}

          {verifiedSummary && (
            <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Verified Subtotal</span>
                <span className="font-mono tabular-nums">{formatPkr(verifiedSummary.subtotalPkr)}</span>
              </div>
              {verifiedSummary.discountPkr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount ({verifiedSummary.appliedCoupon})</span>
                  <span className="font-mono tabular-nums">-{formatPkr(verifiedSummary.discountPkr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">
                  Shipping ({city} · {verifiedSummary.estimatedDays})
                </span>
                <span className="font-mono tabular-nums">
                  {verifiedSummary.isFreeShipping ? 'Free' : formatPkr(verifiedSummary.shippingFeePkr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold text-[#0F2342]">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatPkr(verifiedSummary.totalPkr)}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !verifiedSummary?.verified}
            className="w-full py-3.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561] disabled:opacity-50"
          >
            {submitting ? 'Confirming Order...' : `Place Order (${verifiedSummary ? formatPkr(verifiedSummary.totalPkr) : ''})`}
          </button>
        </aside>
      </form>
    </div>
  );
}
