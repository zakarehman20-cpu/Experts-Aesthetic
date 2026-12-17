import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatPkr } from '../lib/pakistan';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotalPkr,
    updateCartQty,
    removeFromCart,
    settings,
    navigate,
  } = useMarketplace();

  if (!cartOpen) return null;

  const threshold = settings.freeShippingThresholdPkr || 15000;
  const remainingForFree = Math.max(0, threshold - cartSubtotalPkr);

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200"
        aria-label="Shopping Bag"
      >
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#0F2342]" />
            <h2 className="text-xl font-semibold text-[#0F2342]">Your Bag</h2>
          </div>
          <button
            type="button"
            aria-label="Close bag"
            onClick={() => setCartOpen(false)}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
          {remainingForFree === 0
            ? 'Your order qualifies for complimentary standard courier delivery across Pakistan.'
            : `Add ${formatPkr(remainingForFree)} more to unlock free standard shipping (skincare & cosmetics).`}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-slate-500 mb-5">Your shopping bag is currently empty.</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/products');
                }}
                className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-medium rounded-lg hover:bg-[#193561]"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={`${item.productId}_${item.variationName || ''}`} className="py-4 flex gap-4">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-cover rounded-lg bg-slate-100 border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate(`/product/${item.slug}`);
                    }}
                    className="text-sm font-semibold text-slate-900 hover:text-[#0F2342] text-left line-clamp-2"
                  >
                    {item.name}
                  </button>
                  {item.variationName && <div className="text-xs text-slate-500 mt-0.5">{item.variationName}</div>}
                  <div className="text-sm font-semibold text-[#0F2342] font-mono tabular-nums mt-1">
                    {formatPkr(item.unitPricePkr * item.quantity)}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateCartQty(item.productId, item.variationName, item.quantity - 1)}
                        className="p-1.5 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-mono tabular-nums font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateCartQty(item.productId, item.variationName, item.quantity + 1)}
                        className="p-1.5 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => removeFromCart(item.productId, item.variationName)}
                      className="text-slate-400 hover:text-red-600 p-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 px-6 py-5 bg-slate-50 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="text-base font-bold text-[#0F2342] font-mono tabular-nums">
                {formatPkr(cartSubtotalPkr)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="px-4 py-2.5 border border-slate-300 bg-white text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
