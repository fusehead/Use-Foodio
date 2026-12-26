import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminKpiCard } from '../../components/admin/AdminKpiCard';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { computeAdminStats } from '../../services/adminStats';
import { useRiderPayByOrder } from '../../services/riderEarnings';
import { useRateResolver } from '../../context/useRateResolver';
import {
  ShoppingBag,
  DollarSign,
  Store,
  Bike,
  Users,
  Navigation,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Clock,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const {
    currentAdmin,
    orders,
    restaurants,
    riders,
    customers,
    settings,
  } = useAdmin();

  const [analyticsTab, setAnalyticsTab] = useState<'orders' | 'revenue'>('orders');
  const { rateFor } = useRateResolver();

  // Operational metrics
  const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
  const preparingOrders = orders.filter(o => o.status === 'PREPARING' || o.status === 'CONFIRMED').length;
  const readyOrders = orders.filter(o => o.status === 'READY_FOR_PICKUP').length;
  // Deliveries are derived from real orders (a rider has accepted / picked up the order)
  const inTransitDeliveries = orders.filter(
    o => o.status === 'ASSIGNED' || o.status === 'PICKED_UP' || o.status === 'OUT_FOR_DELIVERY'
  ).length;
  // Delayed = still open more than 60 minutes after it was placed
  const delayedDeliveries = orders.filter(
    o =>
      o.status !== 'DELIVERED' &&
      o.status !== 'CANCELLED' &&
      typeof o.createdAtMs === 'number' &&
      Date.now() - o.createdAtMs > 60 * 60 * 1000
  ).length;
  const cancelledOrders = orders.filter(o => o.status === 'CANCELLED').length;
  // Orders cancelled automatically because the restaurant did not answer in time (push-worker/order-timeout.js)
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const autoCancelled24h = orders.filter(o => o.autoCancelled && (o.cancelledAtMs || o.createdAtMs || 0) > dayAgo);
  const refundsDue = orders.filter(o => o.refundDue && o.status === 'CANCELLED');

  const recentOrders = orders.slice(0, 7);

  // Everything below is computed from REAL orders in Firestore
  const riderPay = useRiderPayByOrder();
  const stats = useMemo(
    () => computeAdminStats(orders, rateFor, 7, riderPay),
    [orders, rateFor, riderPay]
  );
  const maxDayOrders = Math.max(1, ...stats.orderDays.map(d => d.total));
  const maxDayGross = Math.max(1, ...stats.revenueDays.map(d => d.gross));
  const fmt = (n: number) => `৳${Math.round(n).toLocaleString('en-US')}`;
  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  })();

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {greeting}, {currentAdmin.name} 👋
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Here's what's happening across Foodio today in Bangladesh District operations.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-xl bg-neutral-900 border border-neutral-800 text-[11px] font-bold text-neutral-400">
              Role: <strong className="text-emerald-400">{currentAdmin.role}</strong>
            </span>
          </div>
        </div>

        {(autoCancelled24h.length > 0 || refundsDue.length > 0) && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-rose-300">
              <AlertTriangle className="w-4 h-4" /> Needs your attention
            </div>
            {autoCancelled24h.length > 0 && (
              <p>
                {autoCancelled24h.length} order{autoCancelled24h.length > 1 ? 's were' : ' was'} cancelled automatically in the last 24 hours because the
                restaurant did not accept in time:{' '}
                {Array.from(new Set(autoCancelled24h.map(o => o.restaurant.name))).slice(0, 4).join(', ')}
                {' '}
                <Link to="/admin/orders" className="underline font-bold">View orders</Link>
              </p>
            )}
            {refundsDue.length > 0 && (
              <p>
                {refundsDue.length} online-paid cancelled order{refundsDue.length > 1 ? 's' : ''} still need a refund ({refundsDue.slice(0, 5).map(o => `#${o.orderNumber}`).join(', ')}).
              </p>
            )}
          </div>
        )}

        {/* SECTION 7: KPI CARDS (6 Grid) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <AdminKpiCard
            title="Today's Orders"
            value={stats.todayOrders}
            icon={ShoppingBag}
            iconColor="text-orange-400"
            subtext="Live from Firebase"
          />
          <AdminKpiCard
            title="Today's Revenue"
            value={fmt(stats.todayRevenue)}
            icon={DollarSign}
            iconColor="text-emerald-400"
            subtext="Delivered orders only"
          />
          <AdminKpiCard
            title="Active Kitchens"
            value={restaurants.filter(r => r.status === 'Active').length}
            icon={Store}
            iconColor="text-sky-400"
            subtext="Live from Firebase"
          />
          <AdminKpiCard
            title="Active Riders"
            value={riders.filter(r => r.status === 'Online' || r.status === 'On Delivery').length}
            icon={Bike}
            iconColor="text-emerald-400"
            subtext="Live from Firebase"
          />
          <AdminKpiCard
            title="Total Customers"
            value={customers.length.toLocaleString()}
            icon={Users}
            iconColor="text-purple-400"
            subtext="Live from Firebase"
          />
          <AdminKpiCard
            title="Active Deliveries"
            value={inTransitDeliveries + readyOrders}
            icon={Navigation}
            iconColor="text-[#FF3B14]"
            subtext="Live from Firebase"
          />
        </div>

        {/* SECTION 10: LIVE OPERATIONS CONTROL (6 Cards) */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Live Operations Center
              </h2>
            </div>
            <Link
              to="/admin/deliveries"
              className="text-xs text-orange-400 hover:underline font-bold flex items-center gap-1"
            >
              <span>Monitor Live Dispatch Map</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Link
              to="/admin/orders?status=PENDING"
              className="p-3.5 bg-neutral-950/80 hover:bg-neutral-950 border border-amber-500/30 rounded-2xl transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-400">New Orders</span>
                <span className="w-2 h-2 rounded-full bg-amber-400" />
              </div>
              <p className="text-2xl font-black text-amber-400 mt-1">{pendingOrders}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Awaiting kitchen acceptance</p>
            </Link>

            <Link
              to="/admin/orders?status=PREPARING"
              className="p-3.5 bg-neutral-950/80 hover:bg-neutral-950 border border-orange-500/30 rounded-2xl transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-400">Preparing</span>
                <span className="w-2 h-2 rounded-full bg-orange-400" />
              </div>
              <p className="text-2xl font-black text-orange-400 mt-1">{preparingOrders}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Cooking in kitchen</p>
            </Link>

            <Link
              to="/admin/orders?status=READY_FOR_PICKUP"
              className="p-3.5 bg-neutral-950/80 hover:bg-neutral-950 border border-purple-500/30 rounded-2xl transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-400">Ready for Pickup</span>
                <span className="w-2 h-2 rounded-full bg-purple-400" />
              </div>
              <p className="text-2xl font-black text-purple-400 mt-1">{readyOrders}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Bagged at counter</p>
            </Link>

            <Link
              to="/admin/deliveries"
              className="p-3.5 bg-neutral-950/80 hover:bg-neutral-950 border border-[#FF3B14]/30 rounded-2xl transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-400">Active Deliveries</span>
                <span className="w-2 h-2 rounded-full bg-[#FF3B14]" />
              </div>
              <p className="text-2xl font-black text-[#FF3B14] mt-1">{inTransitDeliveries}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Riders on road</p>
            </Link>

            <Link
              to="/admin/deliveries?health=Delayed"
              className="p-3.5 bg-neutral-950/80 hover:bg-neutral-950 border border-yellow-500/30 rounded-2xl transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-400">Delayed</span>
                <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
              </div>
              <p className="text-2xl font-black text-yellow-400 mt-1">{delayedDeliveries}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Traffic or kitchen lag</p>
            </Link>

            <Link
              to="/admin/orders?status=CANCELLED"
              className="p-3.5 bg-neutral-950/80 hover:bg-neutral-950 border border-rose-500/30 rounded-2xl transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-400">Cancelled</span>
                <span className="w-2 h-2 rounded-full bg-rose-400" />
              </div>
              <p className="text-2xl font-black text-rose-400 mt-1">{cancelledOrders}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5">Refunded / dropped</p>
            </Link>
          </div>
        </div>

        {/* SECTION 8 & 9: 7-DAY ANALYTICS OVERVIEW */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                7-Day Operational Trends
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Daily order volume distribution and financial gross-to-net settlements.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
              <button
                type="button"
                onClick={() => setAnalyticsTab('orders')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  analyticsTab === 'orders'
                    ? 'bg-[#FF3B14] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Orders Analytics
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsTab('revenue')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  analyticsTab === 'revenue'
                    ? 'bg-[#FF3B14] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Revenue Overview
              </button>
            </div>
          </div>

          {analyticsTab === 'orders' ? (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4 border-b border-neutral-800 pb-3">
                {stats.orderDays.map((day, idx) => {
                  const maxTotal = maxDayOrders;
                  const completedHeight = Math.round((day.completed / maxTotal) * 100);
                  const cancelledHeight = day.cancelled > 0 ? Math.max(4, Math.round((day.cancelled / maxTotal) * 100)) : 0;

                  return (
                    <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                      <span className="text-[10px] font-bold text-white">{day.total}</span>
                      <div className="w-full max-w-[42px] flex flex-col gap-1 items-center justify-end h-32">
                        <div
                          style={{ height: `${completedHeight}%` }}
                          className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-lg transition-all group-hover:brightness-110 shadow-sm"
                          title={`Completed: ${day.completed}`}
                        />
                        <div
                          style={{ height: `${cancelledHeight}%` }}
                          className="w-full bg-rose-500 rounded-sm"
                          title={`Cancelled: ${day.cancelled}`}
                        />
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] font-bold text-neutral-300">{day.day}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between text-xs text-neutral-400 gap-4">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-400" />
                    <span>Completed Deliveries</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-rose-500" />
                    <span>Cancelled Orders</span>
                  </span>
                </div>
                <span className="text-[11px] text-neutral-500">
                  Weekly Total: <strong>{stats.weekOrders} orders</strong> (Avg {Math.round(stats.weekOrders / 7)}/day)
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4 border-b border-neutral-800 pb-3">
                {stats.revenueDays.map((day, idx) => {
                  const barHeight = day.gross > 0 ? Math.max(6, Math.round((day.gross / maxDayGross) * 100)) : 2;

                  return (
                    <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                      <span className="text-[10px] font-bold text-white">{day.gross >= 1000 ? `৳${(day.gross / 1000).toFixed(1)}k` : `৳${day.gross}`}</span>
                      <div
                        style={{ height: `${barHeight}%` }}
                        className="w-full max-w-[42px] bg-gradient-to-t from-orange-600 to-[#FF3B14] rounded-xl transition-all group-hover:brightness-110 shadow-md shadow-[#FF3B14]/20 relative"
                      />
                      <div className="text-center">
                        <p className="text-[11px] font-bold text-neutral-300">{day.day}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
                  <p className="text-[10px] text-neutral-500 font-bold uppercase">7-Day Gross Value</p>
                  <p className="text-base font-black text-white mt-0.5">{fmt(stats.weekGross)}</p>
                </div>
                <Link
                  to="/admin/platform-revenue"
                  className="block p-3 bg-neutral-950 rounded-xl border border-neutral-800 hover:border-emerald-500/40 transition-colors"
                >
                  <p className="text-[10px] text-neutral-500 font-bold uppercase">Net Commission</p>
                  <p className={`text-base font-black mt-0.5 ${stats.weekNetCommission < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {stats.weekNetCommission < 0 ? '-' : ''}{fmt(Math.abs(stats.weekNetCommission))}
                  </p>
                  <p className="text-[10px] text-neutral-500 mt-0.5">Commission {fmt(stats.weekCommission)} - promos {fmt(stats.weekPromoCost)}</p>
                </Link>
                <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
                  <p className="text-[10px] text-neutral-500 font-bold uppercase">Restaurant Payable</p>
                  <p className="text-base font-black text-sky-400 mt-0.5">{fmt(stats.weekRestaurantPayable)}</p>
                </div>
                <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
                  <p className="text-[10px] text-neutral-500 font-bold uppercase">Rider Payout Total</p>
                  <p className="text-base font-black text-amber-400 mt-0.5">{fmt(stats.weekRiderPayable)}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 11: RECENT ORDERS TABLE */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Recent Operational Orders
            </h2>
            <Link
              to="/admin/orders"
              className="text-xs text-orange-400 hover:underline font-bold flex items-center gap-1"
            >
              <span>View All {orders.length} Orders</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="overflow-x-auto -mx-5 sm:mx-0">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-neutral-950/80 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-y border-neutral-800">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Restaurant</th>
                  <th className="py-3 px-4">Rider</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80">
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 px-4 text-center text-neutral-500">
                      No orders yet. New customer orders will appear here instantly.
                    </td>
                  </tr>
                )}
                {recentOrders.map(ord => (
                  <tr key={ord.id} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      <Link to={`/admin/orders/${ord.id}`} className="hover:text-orange-400">
                        {ord.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">{ord.customer.name}</td>
                    <td className="py-3.5 px-4 text-neutral-300">{ord.restaurant.name}</td>
                    <td className="py-3.5 px-4">
                      {ord.rider ? (
                        <span className="flex items-center gap-1 text-emerald-400 font-medium">
                          <Bike className="w-3.5 h-3.5" />
                          <span>{ord.rider.name}</span>
                        </span>
                      ) : (
                        <span className="text-neutral-500 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-black text-white">৳{ord.total}</td>
                    <td className="py-3.5 px-4">
                      <span className="text-[11px] font-mono text-neutral-400 font-bold">
                        {ord.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <AdminStatusBadge status={ord.status} />
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 whitespace-nowrap">
                      {ord.timeline.placed}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/admin/orders/${ord.id}`}
                        className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-750 text-neutral-200 hover:text-white rounded-lg text-xs font-bold transition-colors inline-block"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
