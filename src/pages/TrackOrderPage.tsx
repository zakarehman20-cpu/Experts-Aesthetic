import React, { useEffect, useState } from 'react';
import { ExternalLink, Search, Truck } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatPkr, getCourierTrackingUrl } from '../lib/pakistan';
import { lookupOrderTracking } from '../services/firestoreService';
import type { OrderTracking } from '../types/marketplace';

export function TrackOrderPage() {
  const { currentPath } = useMarketplace();
  const initialQuery = (() => {
    const idx = currentPath.indexOf('?');
    if (idx === -1) return '';
    return new URLSearchParams(currentPath.slice(idx)).get('order') || '';
  })();

  const [orderInput, setOrderInput] = useState(initialQuery);
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const runLookup = async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await lookupOrderTracking(code);
      setTracking(res);
    } catch {
      setTracking(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setOrderInput(initialQuery);
      void runLookup(initialQuery);
    }
  }, [initialQuery]);

  const stages = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentStageIdx = tracking ? stages.indexOf(tracking.status) : -1;
  const courierLink = getCourierTrackingUrl(tracking?.courierName, tracking?.trackingNumber);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-[#0F2342]">Order Tracking</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter your Experts Aesthetic and Services order number (e.g. DV-104281) to verify fulfillment and courier consignment status.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runLookup(orderInput);
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          required
          value={orderInput}
          onChange={(e) => setOrderInput(e.target.value)}
          placeholder="Order Number (e.g., DV-123456)"
          className="flex-1 border border-slate-300 rounded-lg px-4 py-3 text-sm font-mono uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Checking...' : 'Track'}</span>
        </button>
      </form>

      {searched && !loading && !tracking && (
        <div className="border border-slate-200 rounded-xl p-8 bg-slate-50 text-sm text-slate-600 text-center">
          No order found with reference <span className="font-mono font-semibold">{orderInput.toUpperCase()}</span>.
        </div>
      )}

      {tracking && (
        <div className="border border-slate-200 rounded-xl p-6 sm:p-8 bg-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="text-xs text-slate-500">Order Reference</div>
              <div className="text-xl font-bold font-mono text-[#0F2342]">{tracking.orderNumber}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Total Amount</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#0F2342]">
                {formatPkr(tracking.totalPkr)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block">Order Status</span>
              <span className="font-semibold uppercase text-slate-900">{tracking.status}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Payment</span>
              <span className="font-semibold uppercase text-slate-900">{tracking.paymentStatus}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Destination</span>
              <span className="font-semibold text-slate-900">{tracking.city}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Courier</span>
              <span className="font-semibold text-slate-900">{tracking.courierName || 'Pending'}</span>
            </div>
          </div>

          {tracking.status !== 'cancelled' && tracking.status !== 'refunded' && (
            <div className="grid grid-cols-5 gap-2 pt-2">
              {stages.map((st, idx) => {
                const done = idx <= currentStageIdx;
                return (
                  <div key={st} className="space-y-1.5">
                    <div className={`h-1.5 rounded-full ${done ? 'bg-[#0F2342]' : 'bg-slate-200'}`} />
                    <div className={`text-[11px] capitalize ${done ? 'font-semibold text-[#0F2342]' : 'text-slate-400'}`}>
                      {st}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tracking.trackingNumber && (
            <div className="border-t border-slate-200 pt-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <Truck className="w-4 h-4 text-[#0F2342]" />
                <span>
                  Consignment Number: <strong className="font-mono">{tracking.trackingNumber}</strong>
                </span>
              </div>
              {courierLink && (
                <a
                  href={courierLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2342] hover:underline"
                >
                  <span>Courier Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
