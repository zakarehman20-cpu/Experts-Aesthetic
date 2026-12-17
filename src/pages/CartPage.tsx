import React, { useState } from 'react';
import { Minus, Plus, Tag, Trash2 } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { calculateShippingFeePkr, formatPkr, PAKISTAN_CITIES } from '../lib/pakistan';
import { fetchActiveCoupons } from '../services/firestoreService';

export function CartPage() {
  const {
    cart,
    cartSubtotalPkr,
    updateCartQty,
    removeFromCart,
    appliedCouponCode,
    setAppliedCouponCode,
    settings,
    navigate,
    showToast,
  } = useMarketplace();

  const [city, setCity] = useState('Lahore');
  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [discountPkr, setDiscountPkr] = useState(0);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const totalWeight = cart.reduce((sum, i) => sum + (i.weightGrams || 250) * i.quantity, 0);
  const shipping = calculateShippingFeePkr(city, Math.max(0, cartSubtotalPkr - discountPkr), totalWeight, settings);
  const payable = Math.max(0, cartSubtotalPkr - discountPkr + (cart.length > 0 ? shipping.feePkr : 0));

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode('');
      setDiscountPkr(0);
      return;
    }
    setCheckingCoupon(true);
    try {
      const coupons = await fetchActiveCoupons();
      const match = coupons.find((c) => c.code.toUpperCase() === code && c.active);
      if (!match) {
        showToast(`Coupon "${code}" is invalid or expired.`, 'error');
        return;
      }
      if (cartSubtotalPkr < match.minOrderPkr) {
        showToast(`Minimum order of ${formatPkr(match.minOrderPkr)} required for ${code}.`, 'error');
        return;
      }
      let disc =
        match.type === 'percentage'
          ? Math.round((cartSubtotalPkr * match.value) / 100)
          : match.value;
      if (match.maxDiscountPkr && match.maxDiscountPkr > 0) {
        disc = Math.min(disc, match.maxDiscountPkr);
      }
      setAppliedCouponCode(code);
      setDiscountPkr(Math.min(cartSubtotalPkr, disc));
      showToast(`Coupon ${code} applied (-${formatPkr(disc)}).`, 'success');
    } catch {
      showToast('Could not validate coupon.', 'error');
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="font-display text-4xl font-semibold text-[#0F2342] border-b border-slate-200 pb-5 mb-8">
        Shopping Bag
      </h1>

      {cart.length === 0 ? (
        <div className="border border-slate-200 rounded-xl p-12 text-center bg-slate-50">
          <p className="text-sm text-slate-600 mb-5">Your shopping bag is currently empty.</p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="px-6 py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
          >
            Shop Skincare &amp; Equipment
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 border border-slate-200 rounded-xl bg-white divide-y divide-slate-200">
            {cart.map((item) => (
              <div key={`${item.productId}_${item.variationName || ''}`} className="p-5 flex flex-col sm:flex-row gap-5">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-28 h-24 object-cover rounded-lg border border-slate-200 bg-slate-50 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${item.slug}`)}
                        className="text-base font-semibold text-slate-900 hover:text-[#0F2342] text-left"
                      >
                        {item.name}
                      </button>
                      <div className="text-xs text-slate-500 mt-0.5">
                        SKU: {item.sku} {item.variationName ? `· ${item.variationName}` : ''}
                      </div>
                    </div>
                    <div className="text-base font-bold text-[#0F2342] font-mono tabular-nums whitespace-nowrap">
                      {formatPkr(item.unitPricePkr * item.quantity)}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex items-center border border-slate-300 rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.variationName, item.quantity - 1)}
                        className="p-2 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-4 text-xs font-mono tabular-nums font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.variationName, item.quantity + 1)}
                        className="p-2 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variationName)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-5">
            <h2 className="text-lg font-semibold text-[#0F2342]">Order Summary</h2>

            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="block text-xs font-medium text-slate-600">Promotional Coupon Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="DERMA10 or CLINIC5000"
                  className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase"
                />
                <button
                  type="submit"
                  disabled={checkingCoupon}
                  className="px-4 py-2 bg-white border border-slate-300 text-xs font-semibold text-[#0F2342] rounded-lg hover:bg-slate-100"
                >
                  Apply
                </button>
              </div>
              {appliedCouponCode && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Code {appliedCouponCode} active</span>
                </div>
              )}
            </form>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Estimate Shipping City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.estimatedDays})
                  </option>
                ))}
              </select>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-mono tabular-nums font-medium">{formatPkr(cartSubtotalPkr)}</span>
              </div>
              {discountPkr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({appliedCouponCode})</span>
                  <span className="font-mono tabular-nums font-medium">-{formatPkr(discountPkr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Shipping ({city})</span>
                <span className="font-mono tabular-nums font-medium">
                  {shipping.isFreeShipping ? 'Free' : formatPkr(shipping.feePkr)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-[#0F2342]">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatPkr(payable)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
            >
              Proceed to Checkout
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
