import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { ConfirmModal } from '../../components/admin/AdminModals';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ShoppingBag,
  Heart,
  DollarSign,
  Star,
  ShieldCheck,
  AlertTriangle,
  Send,
  CheckCircle,
  Clock,
} from 'lucide-react';

export const AdminCustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { customers, orders, updateCustomerStatus } = useAdmin();

  const customer = customers.find(c => c.id === id);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<'Active' | 'Inactive' | 'Suspended' | null>(null);
  const [messageSent, setMessageSent] = useState(false);

  if (!customer) {
    return (
      <AdminLayout>
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center max-w-lg mx-auto my-12">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Customer Not Found</h2>
          <p className="text-xs text-neutral-400 mb-6">
            The customer identifier "{id}" does not exist in the platform registry.
          </p>
          <Link
            to="/admin/customers"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Customers Directory
          </Link>
        </div>
      </AdminLayout>
    );
  }

  // Customer's order history from admin orders
  // (match by account id, or by phone ONLY when both sides really have one - empty phones must never match)
  const digits = (v?: string) => (v || '').replace(/\D/g, '').slice(-10);
  const customerOrders = orders.filter(
    o =>
      o.customer.id === customer.id ||
      (digits(customer.phone).length >= 10 && digits(o.customer.phone) === digits(customer.phone))
  );

  const handleStatusChange = (status: 'Active' | 'Inactive' | 'Suspended') => {
    setPendingStatus(status);
    setIsConfirmOpen(true);
  };

  const confirmStatusChange = () => {
    if (pendingStatus) {
      updateCustomerStatus(customer.id, pendingStatus);
    }
    setIsConfirmOpen(false);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin/customers')}
              className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-white">{customer.name}</h1>
                <AdminStatusBadge status={customer.status} />
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Customer ID: <span className="font-mono text-neutral-300">{customer.id}</span> • Member since {customer.joinedDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {customer.status !== 'Suspended' ? (
              <button
                type="button"
                onClick={() => handleStatusChange('Suspended')}
                className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 text-xs font-bold transition-colors cursor-pointer"
              >
                Suspend Account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleStatusChange('Active')}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold transition-colors cursor-pointer"
              >
                Reactivate Account
              </button>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Orders</span>
              <ShoppingBag className="w-4 h-4 text-[#FF3B14]" />
            </div>
            <p className="text-2xl font-black text-white">{customer.totalOrders}</p>
            <span className="text-[10px] text-neutral-400">Completed platform deliveries</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Spend</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">৳{customer.totalSpend.toLocaleString()}</p>
            <span className="text-[10px] text-neutral-400">Lifetime gross GMV</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Customer Rating</span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            </div>
            <p className="text-2xl font-black text-white">★ {customer.rating}</p>
            <span className="text-[10px] text-neutral-400">Merchant feedback score</span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Saved Places</span>
              <MapPin className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">{customer.savedAddresses?.length ?? customer.savedAddressesCount ?? 0}</p>
            <span className="text-[10px] text-neutral-400">Verified delivery drop-offs</span>
          </div>
        </div>

        {/* Two Column Layout: Profile Info + Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Profile Card & Addresses */}
          <div className="space-y-6">
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Customer Profile
              </h3>

              <div className="flex items-center gap-3.5 pb-4 border-b border-neutral-800">
                <div className="w-12 h-12 rounded-2xl bg-neutral-800 flex items-center justify-center font-black text-lg text-white">
                  {customer.name.charAt(0)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{customer.name}</h4>
                  <p className="text-xs text-neutral-400">{customer.area}, Bangladesh</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2.5 text-neutral-300">
                  <Phone className="w-4 h-4 text-neutral-500 shrink-0" />
                  <span>{customer.phone}</span>
                </div>
                <div className="flex items-center gap-2.5 text-neutral-300">
                  <Mail className="w-4 h-4 text-neutral-500 shrink-0" />
                  <span className="truncate">{customer.email}</span>
                </div>
                <div className="flex items-start gap-2.5 text-neutral-300">
                  <MapPin className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
                  <span>{customer.address}</span>
                </div>
                <div className="flex items-center gap-2.5 text-neutral-300">
                  <Calendar className="w-4 h-4 text-neutral-500 shrink-0" />
                  <span>Member since {customer.joinedDate}</span>
                </div>
                {customer.signupMethod && (
                  <div className="flex items-center gap-2.5 text-neutral-300">
                    <ShieldCheck className="w-4 h-4 text-neutral-500 shrink-0" />
                    <span>Signed up with {customer.signupMethod === 'google' ? 'Google' : 'Email & password'}</span>
                  </div>
                )}
                {customer.lastLoginAt ? (
                  <div className="flex items-center gap-2.5 text-neutral-300">
                    <Clock className="w-4 h-4 text-neutral-500 shrink-0" />
                    <span>Last login {new Date(customer.lastLoginAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ) : null}
                {customer.savedAddresses && customer.savedAddresses.length > 0 && (
                  <div className="pt-2 border-t border-neutral-800 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                      Saved addresses ({customer.savedAddresses.length})
                    </div>
                    {customer.savedAddresses.map((a, i) => (
                      <div key={i} className="text-neutral-300">
                        <span className="font-bold text-white">{a.label}{a.isDefault ? ' (default)' : ''}:</span> {a.address}, {a.area}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status Selector */}
              <div className="pt-3 border-t border-neutral-800">
                <label className="text-[11px] font-bold text-neutral-400 block mb-2">
                  Account Status Control
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Active', 'Inactive', 'Suspended'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleStatusChange(st)}
                      className={`py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                        customer.status === st
                          ? 'bg-[#FF3B14] text-white shadow-md'
                          : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Saved Delivery Addresses */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Registered Addresses
              </h3>
              {customer.savedAddresses && customer.savedAddresses.length > 0 ? (
                customer.savedAddresses.map((a, i) => (
                  <div key={i} className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${a.isDefault ? 'bg-emerald-400' : 'bg-sky-400'}`} /> {a.label || 'Address'}
                      </span>
                      {a.isDefault && <span className="text-[10px] text-neutral-500">Default</span>}
                    </div>
                    <p className="text-neutral-400">{a.address}</p>
                    <p className="text-[10px] text-neutral-500">Zone: {a.area || '-'}</p>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800">
                  This customer has not saved any address yet.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order History */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Order History</h3>
                  <p className="text-xs text-neutral-400">
                    Recent orders placed by this customer across Foodio restaurants
                  </p>
                </div>
                <span className="text-xs font-bold text-neutral-400">
                  {customerOrders.length} records found
                </span>
              </div>

              {customerOrders.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800">
                  No direct orders found under this account phone number.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                        <th className="pb-3">Order ID</th>
                        <th className="pb-3">Restaurant</th>
                        <th className="pb-3">Items</th>
                        <th className="pb-3">Total</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/60">
                      {customerOrders.map(order => (
                        <tr key={order.id} className="hover:bg-neutral-800/40">
                          <td className="py-3 font-mono font-bold text-orange-400">
                            {order.orderNumber}
                          </td>
                          <td className="py-3 text-white font-medium">
                            {order.restaurant.name}
                          </td>
                          <td className="py-3 text-neutral-400">
                            {order.items.length} items
                          </td>
                          <td className="py-3 font-bold text-white">
                            ৳{order.total}
                          </td>
                          <td className="py-3">
                            <AdminStatusBadge status={order.status} />
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/admin/orders/${order.id}`}
                              className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-[11px] transition-colors"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick Support / Message Box */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Direct Admin Dispatch Note
              </h3>
              <div className="space-y-3">
                <textarea
                  rows={2}
                  placeholder="Send an operational SMS or push notification note to this customer..."
                  className="w-full p-3 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-neutral-500">
                    Sends to registered number {customer.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMessageSent(true);
                      setTimeout(() => setMessageSent(false), 3000);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {messageSent ? 'Dispatched!' : 'Send Notification'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title="Confirm Status Change"
        message={`Are you sure you want to change the status of ${customer.name} to ${pendingStatus}?`}
        confirmLabel="Update Status"
        confirmVariant={pendingStatus === 'Suspended' ? 'danger' : 'primary'}
        onConfirm={confirmStatusChange}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </AdminLayout>
  );
};
