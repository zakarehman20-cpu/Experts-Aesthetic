import React, { useMemo, useState } from 'react';
import { Check, Printer, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatPkr } from '../../lib/pakistan';
import { adminUpdateOrderStatus, adminVerifyBankPayment } from '../../services/firestoreService';
import type { CourierName, Order, OrderStatus, PaymentRecord } from '../../types/marketplace';

interface AdminOrdersPanelProps {
  orders: Order[];
  payments: PaymentRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminOrdersPanel({ orders, payments, onRefresh }: AdminOrdersPanelProps) {
  const { user, showToast } = useMarketplace();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [courierInput, setCourierInput] = useState<CourierName>('TCS');
  const [trackingInput, setTrackingInput] = useState('');
  const [statusInput, setStatusInput] = useState<OrderStatus>('confirmed');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q && !`${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.shippingAddress.city}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const pendingBankPayments = payments.filter((p) => p.status === 'awaiting_verification');

  const handleVerifyPayment = async (p: PaymentRecord, approved: boolean) => {
    if (!user) return;
    try {
      await adminVerifyBankPayment({
        paymentId: p.id,
        orderId: p.orderId,
        orderNumber: p.orderNumber,
        approved,
        adminUid: user.uid,
      });
      await onRefresh();
      showToast(approved ? `Bank payment verified for ${p.orderNumber}.` : `Payment rejected for ${p.orderNumber}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed.', 'error');
    }
  };

  const handleUpdateFulfillment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await adminUpdateOrderStatus({
        orderId: selectedOrder.id,
        orderNumber: selectedOrder.orderNumber,
        status: statusInput,
        courierName: courierInput,
        trackingNumber: trackingInput.trim() || undefined,
        shipmentStatus:
          statusInput === 'delivered'
            ? 'delivered'
            : statusInput === 'shipped'
            ? 'in_transit'
            : statusInput === 'processing'
            ? 'dispatched'
            : 'label_created',
      });
      await onRefresh();
      setSelectedOrder(null);
      showToast(`Order ${selectedOrder.orderNumber} updated.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Manual Bank Transfer Verification Queue */}
      {pendingBankPayments.length > 0 && (
        <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-amber-900">
            Bank Transfer / Raast Payments Awaiting Verification ({pendingBankPayments.length})
          </h3>
          <div className="divide-y divide-amber-200/70">
            {pendingBankPayments.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-mono font-bold text-slate-900">{p.orderNumber}</span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span className="font-mono font-semibold text-[#0F2342]">{formatPkr(p.amountPkr)}</span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span>
                    Ref: <strong className="font-mono">{p.transactionRef || 'N/A'}</strong> ({p.bankName || p.method})
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleVerifyPayment(p, true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-700 text-white font-semibold rounded-lg"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Verify &amp; Confirm Order
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVerifyPayment(p, false)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-red-200 text-red-700 font-semibold rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, customer, email, or Pakistan city..."
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs w-72"
        />
        <div className="flex flex-wrap gap-1.5">
          {['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize ${
                statusFilter === st ? 'bg-[#0F2342] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Order Drawer / Printable Invoice */}
      {selectedOrder && (
        <div className="border-2 border-[#0F2342] rounded-xl p-6 bg-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold font-mono text-[#0F2342]">{selectedOrder.orderNumber}</h3>
              <div className="text-xs text-slate-500">
                {selectedOrder.customerName} · {selectedOrder.customerPhone} · {selectedOrder.shippingAddress.streetAddress}, {selectedOrder.shippingAddress.city}
              </div>
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Invoice
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-3 py-1.5 text-xs text-slate-500"
              >
                Close
              </button>
            </div>
          </div>

          <div className="text-xs space-y-1">
            {selectedOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between py-1 border-b border-slate-100">
                <span>
                  {item.name} × {item.quantity} ({item.sku})
                </span>
                <span className="font-mono tabular-nums">{formatPkr(item.unitPricePkr * item.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2 font-bold text-sm text-[#0F2342]">
              <span>Total ({selectedOrder.paymentMethod} · {selectedOrder.paymentStatus})</span>
              <span className="font-mono tabular-nums">{formatPkr(selectedOrder.totalPkr)}</span>
            </div>
          </div>

          <form onSubmit={handleUpdateFulfillment} className="no-print grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
            <select
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value as OrderStatus)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>
            <select
              value={courierInput}
              onChange={(e) => setCourierInput(e.target.value as CourierName)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              {['TCS', 'Leopards', 'M&P', 'Self Delivery', 'Unassigned'].map((c) => (
                <option key={c} value={c}>
                  Courier: {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              placeholder="Consignment / Tracking #"
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#0F2342] text-white text-xs font-semibold rounded-lg"
            >
              Update Fulfillment
            </button>
          </form>
        </div>
      )}

      {/* Orders Table */}
      <div className="border border-slate-200 rounded-xl bg-white overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="p-3 text-left">Order #</th>
              <th className="p-3 text-left">Customer &amp; City</th>
              <th className="p-3 text-left">Payment</th>
              <th className="p-3 text-left">Courier / CN</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-right">Total (PKR)</th>
              <th className="p-3 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="p-3 font-mono font-semibold text-[#0F2342]">{o.orderNumber}</td>
                <td className="p-3">
                  <div className="font-medium text-slate-900">{o.customerName}</div>
                  <div className="text-[11px] text-slate-500">
                    {o.shippingAddress.city} · {o.customerPhone}
                  </div>
                </td>
                <td className="p-3">
                  <div>{o.paymentMethod}</div>
                  <div className="text-[11px] text-slate-500">{o.paymentStatus}</div>
                </td>
                <td className="p-3">
                  <div>{o.courierName || 'Unassigned'}</div>
                  {o.trackingNumber && <div className="font-mono text-[11px] text-slate-500">{o.trackingNumber}</div>}
                </td>
                <td className="p-3 capitalize font-medium">{o.status}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold">
                  {formatPkr(o.totalPkr)}
                </td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(o);
                      setStatusInput(o.status);
                      setCourierInput(o.courierName || 'TCS');
                      setTrackingInput(o.trackingNumber || '');
                    }}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-100"
                  >
                    Process
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  No orders match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
