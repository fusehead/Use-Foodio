import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Bike,
  AlertCircle,
  Eye,
  XCircle,
  Flame,
  Download,
  CalendarDays,
} from 'lucide-react';
import { RestaurantOrder, RestaurantOrderStatus } from '../../types';

export const PartnerOrdersPage: React.FC = () => {
  const { orders, updateOrderStatus, rejectOrder } = usePartner();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cod' | 'online'>('all');

  // Date filter (the phone's own date; Bangladesh time for restaurants in Bangladesh)
  type DatePreset = 'all' | 'today' | 'yesterday' | '7d' | '30d' | 'custom';
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const dateRange = useMemo((): { start: number; end: number } | null => {
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const day = 86400000;
    const today = startOfDay(new Date());
    switch (datePreset) {
      case 'today':
        return { start: today, end: today + day };
      case 'yesterday':
        return { start: today - day, end: today };
      case '7d':
        return { start: today - 6 * day, end: today + day };
      case '30d':
        return { start: today - 29 * day, end: today + day };
      case 'custom': {
        if (!fromDate && !toDate) return null;
        const start = fromDate ? startOfDay(new Date(`${fromDate}T00:00:00`)) : 0;
        const end = toDate ? startOfDay(new Date(`${toDate}T00:00:00`)) + day : Number.MAX_SAFE_INTEGER;
        return { start, end };
      }
      default:
        return null;
    }
  }, [datePreset, fromDate, toDate]);

  // Reject modal state
  const [selectedOrderForReject, setSelectedOrderForReject] = useState<RestaurantOrder | null>(null);
  const [rejectReason, setRejectReason] = useState('Item unavailable');

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // Tab filter
      if (activeTab === 'new' && order.status !== 'new') return false;
      if (activeTab === 'preparing' && order.status !== 'accepted' && order.status !== 'preparing') return false;
      if (activeTab === 'ready' && order.status !== 'ready' && order.status !== 'picked_up') return false;
      if (activeTab === 'completed' && order.status !== 'completed') return false;
      if (activeTab === 'cancelled' && order.status !== 'cancelled') return false;

      // Date filter: an order without a recorded time (very old / cached) can not be placed on a day, so it is left out
      if (dateRange) {
        if (!order.createdAtMs || order.createdAtMs < dateRange.start || order.createdAtMs >= dateRange.end) return false;
      }

      // Payment filter
      if (paymentFilter !== 'all' && order.paymentMethod !== paymentFilter) return false;

      // Search query (Order ID or customer name)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = order.id.toLowerCase().includes(q);
        const matchesCustomer = order.customer.name.toLowerCase().includes(q);
        const matchesDish = order.items.some(it => it.name.toLowerCase().includes(q));
        if (!matchesId && !matchesCustomer && !matchesDish) return false;
      }

      return true;
    });
  }, [orders, activeTab, paymentFilter, searchQuery, dateRange]);

  const undatedCount = dateRange ? orders.filter(o => !o.createdAtMs).length : 0;
  const completedTotal = filteredOrders.filter(o => o.status === 'completed').reduce((sum, o) => sum + o.total, 0);

  // CSV of exactly what is listed (customer phone and address are left out on purpose)
  const exportCsv = () => {
    const q = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Order', 'Date', 'Time', 'Customer', 'Area', 'Items', 'Subtotal (BDT)', 'Discount (BDT)', 'Delivery fee (BDT)', 'Total (BDT)', 'Payment', 'Status', 'Cancel reason'];
    const rows = filteredOrders.map(o => {
      const d = o.createdAtMs ? new Date(o.createdAtMs) : null;
      return [
        o.id,
        d ? d.toLocaleDateString('en-CA') : '',
        d ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
        o.customer.name,
        o.customer.area,
        o.items.map(it => `${it.quantity} x ${it.name}`).join('; '),
        o.subtotal,
        o.discount,
        o.deliveryFee,
        o.total,
        o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online',
        o.status,
        o.cancelReason || '',
      ];
    });
    // BOM so Excel reads Bangla names correctly
    const csv = '\uFEFF' + [head, ...rows].map(r => r.map(q).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foodio-orders-${new Date().toLocaleDateString('en-CA')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdvanceStatus = (order: RestaurantOrder) => {
    switch (order.status) {
      case 'new':
        updateOrderStatus(order.id, 'accepted');
        break;
      case 'accepted':
        updateOrderStatus(order.id, 'preparing');
        break;
      case 'preparing':
        updateOrderStatus(order.id, 'ready');
        break;
      case 'ready':
        updateOrderStatus(order.id, 'picked_up');
        break;
      case 'picked_up':
        updateOrderStatus(order.id, 'completed');
        break;
    }
  };

  const handleConfirmReject = () => {
    if (selectedOrderForReject) {
      rejectOrder(selectedOrderForReject.id, rejectReason);
      setSelectedOrderForReject(null);
    }
  };

  const getStatusBadge = (status: RestaurantOrder['status']) => {
    switch (status) {
      case 'new':
        return 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse font-extrabold';
      case 'accepted':
        return 'bg-blue-50 text-blue-700 border-blue-200 font-bold';
      case 'preparing':
        return 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
      case 'ready':
        return 'bg-purple-50 text-purple-700 border-purple-200 font-bold';
      case 'picked_up':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 font-bold';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
      case 'cancelled':
        return 'bg-neutral-100 text-neutral-500 border-neutral-200';
    }
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 animate-fadeIn">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Order Management
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Process customer tickets, monitor food preparation, and coordinate rider handoffs.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200/80">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>Real-time Live Orders</span>
          </div>
        </div>

        {/* Filter Controls: Tabs + Search + Payment */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold text-neutral-600 scrollbar-none">
            {[
              { id: 'all', label: 'All Orders', count: orders.length },
              { id: 'new', label: 'New', count: orders.filter(o => o.status === 'new').length },
              {
                id: 'preparing',
                label: 'Preparing',
                count: orders.filter(o => o.status === 'accepted' || o.status === 'preparing').length,
              },
              {
                id: 'ready',
                label: 'Ready / Dispatch',
                count: orders.filter(o => o.status === 'ready' || o.status === 'picked_up').length,
              },
              {
                id: 'completed',
                label: 'Completed',
                count: orders.filter(o => o.status === 'completed').length,
              },
              {
                id: 'cancelled',
                label: 'Cancelled',
                count: orders.filter(o => o.status === 'cancelled').length,
              },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? 'bg-[#111418] text-white shadow-xs'
                    : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    activeTab === tab.id
                      ? 'bg-neutral-800 text-neutral-200'
                      : 'bg-neutral-200/80 text-neutral-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Bar & Payment filter */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-neutral-100">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search order ID (e.g. FD-1032), customer, or food..."
                className="w-full pl-10 pr-4 py-2 text-xs border border-neutral-200 rounded-xl focus:ring-2 focus:ring-[#FF3B14] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-neutral-400 font-medium whitespace-nowrap">
                Payment:
              </span>
              <select
                value={paymentFilter}
                onChange={e => setPaymentFilter(e.target.value as any)}
                className="px-3 py-2 text-xs border border-neutral-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
              >
                <option value="all">All Methods</option>
                <option value="cod">Cash on Delivery</option>
                <option value="online">Online Payment</option>
              </select>
            </div>
          </div>
        </div>

        {/* Date filter + export */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-neutral-500 mr-1">
              <CalendarDays className="w-4 h-4" /> Date
            </span>
            {([
              ['all', 'All time'],
              ['today', 'Today'],
              ['yesterday', 'Yesterday'],
              ['7d', 'Last 7 days'],
              ['30d', 'Last 30 days'],
              ['custom', 'Pick dates'],
            ] as [DatePreset, string][]).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDatePreset(id)}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  datePreset === id ? 'bg-[#111418] text-white' : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2 text-neutral-500 font-bold">
                From
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={e => setFromDate(e.target.value)}
                  className="px-3 py-1.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </label>
              <label className="flex items-center gap-2 text-neutral-500 font-bold">
                To
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={e => setToDate(e.target.value)}
                  className="px-3 py-1.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-100 text-xs">
            <p className="text-neutral-500">
              <strong className="text-neutral-900">{filteredOrders.length}</strong> order{filteredOrders.length === 1 ? '' : 's'} shown
              {completedTotal > 0 && (
                <>
                  {' '}
                  · completed sales <strong className="text-neutral-900">৳{completedTotal.toLocaleString()}</strong>
                </>
              )}
              {undatedCount > 0 && <span className="text-amber-700"> · {undatedCount} old order{undatedCount === 1 ? '' : 's'} without a date are hidden</span>}
            </p>
            <button
              type="button"
              onClick={exportCsv}
              disabled={filteredOrders.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </button>
          </div>
        </div>

        {/* Orders List / Cards */}
        {filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map(order => (
              <div
                key={order.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] hover:shadow-md transition-all space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-100 gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-extrabold text-neutral-900">
                      #{order.id}
                    </span>
                    <span className="text-xs text-neutral-400">
                      • {order.createdAt}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700">
                      {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid Online'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs uppercase border ${getStatusBadge(
                        order.status
                      )}`}
                    >
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Customer info & Items summary */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                  {/* Customer (5 cols) */}
                  <div className="md:col-span-5 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 space-y-1">
                    <div className="font-bold text-neutral-800">
                      {order.customer.name}
                    </div>
                    <div className="text-neutral-500">
                      {order.customer.phone} • {order.customer.area}
                    </div>
                    <div className="text-neutral-400 text-[11px] truncate">
                      {order.customer.address}
                    </div>
                    {order.customer.instructions && (
                      <div className="text-amber-800 bg-amber-50 p-1.5 rounded-lg border border-amber-200 text-[11px] mt-1">
                        Note: {order.customer.instructions}
                      </div>
                    )}
                  </div>

                  {/* Items (7 cols) */}
                  <div className="md:col-span-7 space-y-2">
                    <div className="space-y-1 text-neutral-700">
                      {order.items.map(it => (
                        <div key={it.id} className="flex justify-between items-center py-0.5">
                          <span className="flex items-center gap-2">
                            <strong className="text-[#FF3B14]">{it.quantity}x</strong>
                            <span>{it.name}</span>
                          </span>
                          <span className="font-bold text-neutral-900">
                            ৳{it.price * it.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-neutral-100 flex justify-between items-center font-bold text-neutral-900">
                      <span className="text-neutral-500">Total Bill Amount:</span>
                      <span className="text-base text-[#FF3B14]">৳{order.total}</span>
                    </div>
                  </div>
                </div>

                {/* Action footer */}
                <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={`/partner/orders/${order.id}`}
                    className="text-xs font-bold text-neutral-600 hover:text-[#FF3B14] flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Full Receipt & Timeline</span>
                  </Link>

                  <div className="flex items-center gap-2">
                    {order.status === 'new' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedOrderForReject(order)}
                          className="px-3.5 py-1.5 rounded-xl border border-neutral-200 hover:bg-neutral-100 text-neutral-700 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(order)}
                          className="px-4 py-1.5 rounded-xl bg-[#FF3B14] hover:bg-[#e02600] text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
                        >
                          Accept Order ✓
                        </button>
                      </>
                    )}

                    {order.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(order)}
                        className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
                      >
                        Start Preparing 👨‍🍳
                      </button>
                    )}

                    {order.status === 'preparing' && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(order)}
                        className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
                      >
                        Mark Ready for Pickup 📦
                      </button>
                    )}

                    {order.status === 'ready' && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(order)}
                        className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Bike className="w-3.5 h-3.5" />
                        <span>Hand to Foodio Rider 🚴</span>
                      </button>
                    )}

                    {order.status === 'picked_up' && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(order)}
                        className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
                      >
                        Mark Completed ✓
                      </button>
                    )}

                    {order.status === 'completed' && (
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Order Fulfilled</span>
                      </span>
                    )}

                    {order.status === 'cancelled' && (
                      <span className="text-xs font-semibold text-rose-500 flex items-center gap-1">
                        <XCircle className="w-4 h-4" />
                        <span>Cancelled ({order.cancelReason || 'Customer Request'})</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            type="filter"
            title="No orders found"
            description="No orders currently match your filter or search criteria. New customer orders placed on Foodio will appear here in real-time."
          />
        )}
      </div>

      {/* Reject Modal */}
      {selectedOrderForReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 space-y-4 animate-scaleIn">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-bold text-base text-neutral-900">
                Reject Order #{selectedOrderForReject.id}?
              </h3>
            </div>
            <p className="text-xs text-neutral-500">
              Please specify the reason for cancelling this customer order.
            </p>

            <div className="space-y-2 text-xs">
              {[
                'Restaurant too busy',
                'Item unavailable',
                'Restaurant temporarily closed',
                'Other kitchen emergency',
              ].map(reason => (
                <label
                  key={reason}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="rejectReason"
                    value={reason}
                    checked={rejectReason === reason}
                    onChange={() => setRejectReason(reason)}
                    className="text-[#FF3B14] focus:ring-[#FF3B14]"
                  />
                  <span className="font-medium text-neutral-800">{reason}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedOrderForReject(null)}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmReject}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}
    </PartnerLayout>
  );
};
