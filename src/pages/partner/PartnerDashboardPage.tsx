import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import {
  ShoppingBag,
  DollarSign,
  Clock,
  Star,
  Plus,
  ArrowRight,
  Store,
  Calendar,
  Eye,
  CheckCircle2,
  Bike,
  Sparkles,
  Flame,
} from 'lucide-react';
import { RestaurantOrder } from '../../types';

export const PartnerDashboardPage: React.FC = () => {
  const { restaurant, orders, updateOrderStatus } = usePartner();
  const navigate = useNavigate();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const pendingOrders = orders.filter(
    o => o.status === 'new' || o.status === 'accepted' || o.status === 'preparing'
  );

  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const completedToday = orders.filter(o => o.status === 'completed' && (o.createdAtMs || 0) >= startOfToday);

  const todaySales = completedToday.reduce((acc, curr) => acc + curr.total, 0);

  const handleQuickAdvance = (order: RestaurantOrder) => {
    if (order.status === 'new') {
      updateOrderStatus(order.id, 'accepted');
    } else if (order.status === 'accepted') {
      updateOrderStatus(order.id, 'preparing');
    } else if (order.status === 'preparing') {
      updateOrderStatus(order.id, 'ready');
    } else if (order.status === 'ready') {
      updateOrderStatus(order.id, 'picked_up');
    } else if (order.status === 'picked_up') {
      updateOrderStatus(order.id, 'completed');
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
        {/* ================= DASHBOARD HEADER ================= */}
        <div className="relative overflow-hidden bg-gradient-to-br from-white via-white to-orange-50/70 border border-neutral-200/80 rounded-3xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div
            className="absolute -right-10 -bottom-10 w-60 h-60 bg-[#FF3B14]/10 rounded-full blur-2xl pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                  {restaurant.area ? `${restaurant.area} Partner` : 'Foodio Partner'}
                </span>
                <span className="text-neutral-400">•</span>
                <span className="text-xs text-neutral-500">ID: {restaurant.id}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
                {greeting}, {restaurant.name}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500">
                Here's what's happening with your restaurant today.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto">
              <Link
                to="/partner/menu/add"
                className="px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-[#FF3B14]/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Food Item</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ================= 4 REAL SUMMARY CARDS ================= */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-semibold px-1">
            <span>LIVE METRICS OVERVIEW</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
              Real-time
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1 */}
            <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-orange-50 text-[#FF3B14] flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-neutral-900">
                {orders.length}
              </div>
              <div className="text-xs font-semibold text-neutral-500">
                Total Orders Received
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-neutral-900">
                ৳{todaySales.toLocaleString()}
              </div>
              <div className="text-xs font-semibold text-neutral-500">
                Completed Sales
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-neutral-900">
                {pendingOrders.length}
              </div>
              <div className="text-xs font-semibold text-neutral-500">
                Active Kitchen Orders
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
                <Star className="w-5 h-5" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-neutral-900">
                {restaurant.rating ? restaurant.rating.toFixed(1) : '5.0'}
              </div>
              <div className="text-xs font-semibold text-neutral-500">
                Rating ({restaurant.reviewCount || 0} reviews)
              </div>
            </div>
          </div>
        </div>

        {/* ================= QUICK ACTIONS ================= */}
        <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          <h3 className="font-extrabold text-sm text-neutral-900">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Link
              to="/partner/menu/add"
              className="p-3.5 rounded-2xl bg-neutral-50 hover:bg-orange-50/60 border border-neutral-200/80 hover:border-[#FF3B14]/40 transition-all flex flex-col items-center text-center gap-2"
            >
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#FF3B14] flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-neutral-800">Add Food Item</span>
            </Link>

            <Link
              to="/partner/orders"
              className="p-3.5 rounded-2xl bg-neutral-50 hover:bg-orange-50/60 border border-neutral-200/80 hover:border-[#FF3B14]/40 transition-all flex flex-col items-center text-center gap-2"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-neutral-800">View Orders</span>
            </Link>

            <Link
              to="/partner/restaurant/edit"
              className="p-3.5 rounded-2xl bg-neutral-50 hover:bg-orange-50/60 border border-neutral-200/80 hover:border-[#FF3B14]/40 transition-all flex flex-col items-center text-center gap-2"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-neutral-800">Edit Restaurant</span>
            </Link>

            <Link
              to="/partner/restaurant/hours"
              className="p-3.5 rounded-2xl bg-neutral-50 hover:bg-orange-50/60 border border-neutral-200/80 hover:border-[#FF3B14]/40 transition-all flex flex-col items-center text-center gap-2"
            >
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-neutral-800">Manage Hours</span>
            </Link>

            <Link
              to="/partner/reviews"
              className="p-3.5 rounded-2xl bg-neutral-50 hover:bg-orange-50/60 border border-neutral-200/80 hover:border-[#FF3B14]/40 transition-all flex flex-col items-center text-center gap-2 col-span-2 sm:col-span-1"
            >
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <Star className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-neutral-800">View Reviews</span>
            </Link>
          </div>
        </div>

        {/* ================= TODAY'S ORDERS TABLE ================= */}
        <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] overflow-hidden">
          <div className="p-6 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-base text-neutral-900">
                Today's Live Orders
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Real-time queue of incoming, preparing, and dispatched kitchen orders.
              </p>
            </div>

            <Link
              to="/partner/orders"
              className="text-xs font-bold text-[#FF3B14] hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              <span>View All ({orders.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-100 text-neutral-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Order ID</th>
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Dishes / Items</th>
                  <th className="py-3.5 px-6">Amount</th>
                  <th className="py-3.5 px-6">Time</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Kitchen Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orders.slice(0, 6).map(order => (
                  <tr key={order.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-neutral-900">
                      <Link
                        to={`/partner/orders/${order.id}`}
                        className="hover:text-[#FF3B14] hover:underline"
                      >
                        #{order.id}
                      </Link>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-neutral-900">
                        {order.customer.name}
                      </div>
                      <div className="text-[11px] text-neutral-400">
                        {order.customer.area}
                      </div>
                    </td>
                    <td className="py-4 px-6 max-w-xs truncate text-neutral-600">
                      {order.items.map(it => `${it.quantity}x ${it.name}`).join(', ')}
                    </td>
                    <td className="py-4 px-6 font-bold text-neutral-900">
                      ৳{order.total}{' '}
                      <span className="text-[10px] text-neutral-400 font-normal">
                        ({order.paymentMethod === 'cod' ? 'COD' : 'Online'})
                      </span>
                    </td>
                    <td className="py-4 px-6 text-neutral-500">
                      {order.createdAt}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[10px] uppercase border ${getStatusBadge(
                          order.status
                        )}`}
                      >
                        {order.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {order.status === 'new' && (
                          <button
                            type="button"
                            onClick={() => handleQuickAdvance(order)}
                            className="px-2.5 py-1 bg-[#FF3B14] hover:bg-[#e02600] text-white text-[11px] font-bold rounded-lg cursor-pointer transition-colors shadow-xs"
                          >
                            Accept
                          </button>
                        )}
                        {order.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => handleQuickAdvance(order)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-colors shadow-xs"
                          >
                            Start Prep
                          </button>
                        )}
                        {order.status === 'preparing' && (
                          <button
                            type="button"
                            onClick={() => handleQuickAdvance(order)}
                            className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-colors shadow-xs"
                          >
                            Mark Ready
                          </button>
                        )}
                        {order.status === 'ready' && (
                          <button
                            type="button"
                            onClick={() => handleQuickAdvance(order)}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-colors shadow-xs"
                          >
                            Hand to Rider
                          </button>
                        )}
                        <Link
                          to={`/partner/orders/${order.id}`}
                          className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-100 text-neutral-600"
                          title="View Order Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View */}
          <div className="md:hidden divide-y divide-neutral-100 p-4 space-y-4">
            {orders.slice(0, 5).map(order => (
              <div key={order.id} className="pt-4 first:pt-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-mono font-bold text-sm text-neutral-900">
                    #{order.id}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase border ${getStatusBadge(
                      order.status
                    )}`}
                  >
                    {order.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="text-xs text-neutral-600 space-y-1">
                  <div><strong>Customer:</strong> {order.customer.name} ({order.customer.area})</div>
                  <div className="text-neutral-500">
                    {order.items.map(it => `${it.quantity}x ${it.name}`).join(', ')}
                  </div>
                  <div className="flex justify-between font-bold text-neutral-900 pt-1">
                    <span>Total: ৳{order.total}</span>
                    <span className="text-neutral-400 font-normal">{order.createdAt}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Link
                    to={`/partner/orders/${order.id}`}
                    className="text-xs font-bold text-neutral-700 hover:text-[#FF3B14]"
                  >
                    View Details →
                  </Link>

                  {order.status !== 'completed' && order.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleQuickAdvance(order)}
                      className="px-3 py-1.5 rounded-xl bg-[#111418] text-white text-xs font-bold"
                    >
                      Advance Status
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PartnerLayout>
  );
};
