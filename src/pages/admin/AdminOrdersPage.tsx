import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { AssignRiderModal, ConfirmModal } from '../../components/admin/AdminModals';
import { OrderLifecycleStatus } from '../../types/admin';
import { AdminCitySelect, orderCity } from '../../components/admin/AdminCitySelect';
import {
  ShoppingBag,
  Search,
  Filter,
  Bike,
  Store,
  ChevronRight,
  Sparkles,
  ArrowUpDown,
  Download,
  X,
} from 'lucide-react';

export const AdminOrdersPage: React.FC = () => {
  const { orders, updateOrderStatus, assignRiderToOrder, restaurants } = useAdmin();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatusTab = searchParams.get('status') || 'ALL';
  const [activeTab, setActiveTab] = useState<string>(initialStatusTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<string>('ALL');
  const [selectedPayment, setSelectedPayment] = useState<string>('ALL');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');

  // Modals state
  const [assignModal, setAssignModal] = useState<{ open: boolean; orderId: string; orderNumber: string }>({
    open: false,
    orderId: '',
    orderNumber: '',
  });
  const [cancelModal, setCancelModal] = useState<{ open: boolean; orderId: string; orderNumber: string }>({
    open: false,
    orderId: '',
    orderNumber: '',
  });

  const tabs = [
    { key: 'ALL', label: 'All Orders' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'PREPARING', label: 'Preparing' },
    { key: 'READY_FOR_PICKUP', label: 'Ready' },
    { key: 'ASSIGNED', label: 'Assigned' },
    { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { key: 'DELIVERED', label: 'Delivered' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  // Filter orders
  const filteredOrders = orders.filter(ord => {
    const matchesTab = activeTab === 'ALL' ? true : ord.status === activeTab;
    const matchesSearch =
      ord.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ord.rider && ord.rider.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRest =
      selectedRestaurant === 'ALL' ? true : ord.restaurant.id === selectedRestaurant;
    const matchesPayment =
      selectedPayment === 'ALL' ? true : ord.paymentMethod === selectedPayment;

    const matchesCity = selectedCity === 'ALL' ? true : orderCity(ord) === selectedCity;

    return matchesTab && matchesSearch && matchesRest && matchesPayment && matchesCity;
  });

  const handleExportCSV = () => {
    alert('Export Service: Order statement compiled and exported as CSV report.');
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Order Management</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Live tracking, rider assignment, and lifecycle control across all active orders.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-neutral-800 text-xs scrollbar-none">
          {tabs.map(tab => {
            const count =
              tab.key === 'ALL' ? orders.length : orders.filter(o => o.status === tab.key).length;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSearchParams(tab.key === 'ALL' ? {} : { status: tab.key });
                }}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-[#FF3B14] text-white shadow-md shadow-[#FF3B14]/20'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-white/25 text-white' : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* FILTERS & SEARCH BAR */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Order #, Customer, Restaurant..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>

          {/* City Filter */}
          <div>
            <AdminCitySelect value={selectedCity} onChange={setSelectedCity} />
          </div>

          {/* Restaurant Filter */}
          <div>
            <select
              value={selectedRestaurant}
              onChange={e => setSelectedRestaurant(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Restaurants</option>
              {restaurants.map(r => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Filter */}
          <div>
            <select
              value={selectedPayment}
              onChange={e => setSelectedPayment(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]"
            >
              <option value="ALL">All Payment Methods</option>
              <option value="COD">Cash on Delivery (COD)</option>
              <option value="bKash">bKash Mobile Wallet</option>
              <option value="Nagad">Nagad Mobile Wallet</option>
              <option value="Card">Debit / Credit Card</option>
            </select>
          </div>

          {/* Reset Filters */}
          <div className="flex items-center justify-end">
            {(searchQuery || selectedRestaurant !== 'ALL' || selectedPayment !== 'ALL' || selectedCity !== 'ALL' || activeTab !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedRestaurant('ALL');
                  setSelectedPayment('ALL');
                  setSelectedCity('ALL');
                  setActiveTab('ALL');
                  setSearchParams({});
                }}
                className="text-xs text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* ORDERS TABLE */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-neutral-950/80 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Restaurant</th>
                  <th className="py-3 px-4">Rider</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-neutral-500">
                      <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="font-bold text-white">No orders match your filter criteria.</p>
                      <p className="text-xs text-neutral-500 mt-1">
                        Try modifying search query or active status tab.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(ord => (
                    <tr key={ord.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-white whitespace-nowrap">
                        <Link to={`/admin/orders/${ord.id}`} className="hover:text-orange-400">
                          {ord.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">{ord.customer.name}</p>
                        <p className="text-[11px] text-neutral-500">{ord.customer.area}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{ord.restaurant.name}</p>
                        <p className="text-[11px] text-neutral-500">{ord.restaurant.area}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {ord.rider ? (
                          <div className="flex items-center gap-1.5 text-emerald-400">
                            <Bike className="w-3.5 h-3.5" />
                            <span className="font-bold">{ord.rider.name}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setAssignModal({
                                open: true,
                                orderId: ord.id,
                                orderNumber: ord.orderNumber,
                              })
                            }
                            className="px-2 py-0.5 rounded bg-orange-500/10 hover:bg-orange-500/20 text-[#FF3B14] font-bold text-[10px] border border-orange-500/30 cursor-pointer"
                          >
                            + Assign Rider
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {ord.items.reduce((s, it) => s + it.quantity, 0)} items
                      </td>
                      <td className="py-3.5 px-4 font-black text-white whitespace-nowrap">
                        ৳{ord.total}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-neutral-300 font-bold mr-1">
                          {ord.paymentMethod}
                        </span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                            ord.paymentStatus === 'Paid'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : ord.paymentStatus === 'Refunded'
                              ? 'bg-purple-500/20 text-purple-400'
                              : ord.paymentStatus === 'Cancelled'
                              ? 'bg-neutral-700/50 text-neutral-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <AdminStatusBadge status={ord.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/orders/${ord.id}`}
                            className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-750 text-neutral-200 hover:text-white rounded-lg text-xs font-bold transition-colors"
                          >
                            Details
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

      {/* Assign Rider Modal */}
      <AssignRiderModal
        isOpen={assignModal.open}
        orderNumber={assignModal.orderNumber}
        onAssign={riderId => assignRiderToOrder(assignModal.orderId, riderId)}
        onCancel={() => setAssignModal({ open: false, orderId: '', orderNumber: '' })}
      />

      {/* Cancel Order Confirm Modal */}
      <ConfirmModal
        isOpen={cancelModal.open}
        title="Cancel Customer Order"
        message={`Are you sure you want to cancel ${cancelModal.orderNumber}? This will mark order as cancelled, notify customer and merchant, and process refund if prepaid.`}
        confirmLabel="Cancel Order"
        confirmVariant="danger"
        onConfirm={() => {
          updateOrderStatus(cancelModal.orderId, 'CANCELLED', 'Admin operational override cancellation');
          setCancelModal({ open: false, orderId: '', orderNumber: '' });
        }}
        onCancel={() => setCancelModal({ open: false, orderId: '', orderNumber: '' })}
      />
    </AdminLayout>
  );
};
