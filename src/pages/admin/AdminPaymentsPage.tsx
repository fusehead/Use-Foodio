import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { ConfirmModal } from '../../components/admin/AdminModals';
import {
  CreditCard,
  Search,
  Filter,
  DollarSign,
  CheckCircle2,
  Clock,
  RotateCcw,
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

export const AdminPaymentsPage: React.FC = () => {
  const { orders, updateOrderStatus } = useAdmin();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refundModal, setRefundModal] = useState<{
    isOpen: boolean;
    orderId: string;
    orderNumber: string;
    amount: number;
    customerName: string;
  }>({
    isOpen: false,
    orderId: '',
    orderNumber: '',
    amount: 0,
    customerName: '',
  });

  // One payment line per order. The payment status comes from what really happened to the order (see docToAdminOrder):
  // delivered cash-on-delivery = Paid (cash collected), cancelled = Cancelled (no money moved), otherwise Pending.
  // Payment ids follow the order number, so they never change when new orders arrive.
  const payments = orders.map(order => ({
    id: `PAY-${order.orderNumber}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customer: order.customer.name,
    customerPhone: order.customer.phone,
    amount: order.total,
    method: order.paymentMethod,
    status: order.paymentStatus,
    date: order.createdAt,
    refundDue: order.refundDue === true && order.paymentStatus === 'Paid',
    transactionId: undefined as string | undefined, // no online gateway is connected yet, so there is no real transaction id to show
  }));

  const filtered = payments.filter(p => {
    const matchesSearch =
      p.id.toLowerCase().includes(search.toLowerCase()) ||
      p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.customer.toLowerCase().includes(search.toLowerCase()) ||
      (p.transactionId && p.transactionId.toLowerCase().includes(search.toLowerCase()));

    const matchesMethod = methodFilter === 'ALL' || p.method === methodFilter;
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;

    return matchesSearch && matchesMethod && matchesStatus;
  });

  // Cancelled orders are not sales: they are left out of every total.
  const live = payments.filter(p => p.status !== 'Cancelled');
  const totalGross = live.reduce((acc, p) => acc + p.amount, 0);
  const totalPaid = live.filter(p => p.status === 'Paid').reduce((acc, p) => acc + p.amount, 0);
  const totalPending = live.filter(p => p.status === 'Pending').reduce((acc, p) => acc + p.amount, 0);
  const totalRefunded = payments.filter(p => p.status === 'Refunded').reduce((acc, p) => acc + p.amount, 0);
  const cancelledCount = payments.length - live.length;

  const handleOpenRefund = (p: typeof payments[0]) => {
    setRefundModal({
      isOpen: true,
      orderId: p.orderId,
      orderNumber: p.orderNumber,
      amount: p.amount,
      customerName: p.customer,
    });
  };

  const handleConfirmRefund = () => {
    // Mark order as cancelled/refunded
    updateOrderStatus(refundModal.orderId, 'CANCELLED', 'Admin refunded transaction');
    setRefundModal(prev => ({ ...prev, isOpen: false }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">Payment Operations</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Gateway & COD Ledger
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Payment verification, mobile financial services (bKash, Nagad), Cash on Delivery reconciliation & refund claims.
            </p>
          </div>

          <div className="px-3.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-bold text-neutral-300">
            Orders: <strong className="text-white">{live.length}</strong>
            {cancelledCount > 0 && <span className="text-neutral-500"> · {cancelledCount} cancelled</span>}
          </div>
        </div>

        {/* Financial KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Gross Volume</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">৳{totalGross.toLocaleString()}</p>
            <span className="text-[10px] text-neutral-400">All orders except cancelled</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Settled & Paid</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-emerald-400">৳{totalPaid.toLocaleString()}</p>
            <span className="text-[10px] text-neutral-400">Delivered, cash collected</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Pending COD</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400">৳{totalPending.toLocaleString()}</p>
            <span className="text-[10px] text-neutral-400">Orders not delivered yet</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Refunds</span>
              <RotateCcw className="w-4 h-4 text-rose-400" />
            </div>
            <p className="text-2xl font-black text-rose-400">৳{totalRefunded.toLocaleString()}</p>
            <span className="text-[10px] text-neutral-400">Reversed payments</span>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search payment ID, order #, customer, txn ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          <div>
            <select
              value={methodFilter}
              onChange={e => setMethodFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Payment Methods</option>
              <option value="COD">Cash on Delivery (COD)</option>
              <option value="bKash">bKash Mobile Wallet</option>
              <option value="Nagad">Nagad MFS</option>
              <option value="Card">Visa / Mastercard</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Payment Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Payments Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Payment ID</th>
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Method / TXN</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-neutral-500">
                      No payment records match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map(p => (
                    <tr key={p.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-white">
                        {p.id}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-orange-400">
                        <Link to={`/admin/orders/${p.orderId}`} className="hover:underline">
                          {p.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">{p.customer}</p>
                        <p className="text-[10px] text-neutral-500">{p.customerPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 font-black text-white text-sm">
                        ৳{p.amount}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              p.method === 'bKash'
                                ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30'
                                : p.method === 'Nagad'
                                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                : p.method === 'Card'
                                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                                : 'bg-neutral-800 text-neutral-300'
                            }`}
                          >
                            {p.method}
                          </span>
                        </div>
                        {p.transactionId && (
                          <p className="text-[10px] font-mono text-neutral-500 mt-0.5">
                            {p.transactionId}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                        {p.date}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            p.status === 'Paid'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : p.status === 'Pending'
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : p.status === 'Refunded'
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                              : p.status === 'Cancelled'
                              ? 'bg-neutral-800 text-neutral-500 border border-neutral-700 line-through'
                              : 'bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {p.refundDue && (
                            <span className="px-2 py-1 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-bold">
                              Refund due
                            </span>
                          )}
                          {/* a delivered cash-on-delivery order is never refunded here: refund only applies to online payments */}
                          {p.status === 'Paid' && p.method !== 'COD' && (
                            <button
                              type="button"
                              onClick={() => handleOpenRefund(p)}
                              className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              Refund
                            </button>
                          )}
                          <Link
                            to={`/admin/orders/${p.orderId}`}
                            className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-[11px] font-bold transition-colors"
                          >
                            Order
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={refundModal.isOpen}
        title="Authorize Customer Refund"
        message={`Confirm refund of ৳${refundModal.amount} for Order ${refundModal.orderNumber} to customer ${refundModal.customerName}? (transaction will be marked refunded)`}
        confirmLabel="Confirm Refund"
        confirmVariant="danger"
        onConfirm={handleConfirmRefund}
        onCancel={() => setRefundModal(prev => ({ ...prev, isOpen: false }))}
      />
    </AdminLayout>
  );
};
