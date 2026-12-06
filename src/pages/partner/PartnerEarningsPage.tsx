import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { PayoutPanel } from '../../components/common/PayoutPanel';
import { auth } from '../../services/firebase';
import { subscribeRestaurantOrders } from '../../services/orderSync';
import { getStoredRestaurants } from '../../services/restaurantStorage';
import { subscribeCommissionRate } from '../../services/commissionRates';
import { buildRestaurantStats, buildStatementCsv } from '../../services/restaurantAnalytics';
import {
  PayoutRequest,
  PayoutInput,
  commissionFor,
  createPayoutRequest,
  restaurantNetEarned,
  subscribeOwnPayouts,
  summarizeBalance,
} from '../../services/payouts';

export const PartnerEarningsPage: React.FC = () => {
  const { restaurant } = usePartner();

  // Real restaurant balance: completed orders (from Firestore) minus the platform commission, minus payouts.
  const [uid, setUid] = useState<string>(auth.currentUser?.uid || '');
  const [rawOrders, setRawOrders] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);

  useEffect(() => onAuthStateChanged(auth, u => setUid(u?.uid || '')), []);
  useEffect(() => {
    if (!restaurant.id) return;
    return subscribeRestaurantOrders(restaurant.id, setRawOrders);
  }, [restaurant.id]);
  useEffect(() => {
    if (!uid) return;
    return subscribeOwnPayouts(uid, setPayouts);
  }, [uid]);

  // The commission % is set by Foodio (admin only). Until it is loaded the default applies.
  const [cloudRate, setCloudRate] = useState<number | null>(null);
  useEffect(() => {
    if (!restaurant.id) return;
    return subscribeCommissionRate(restaurant.id, setCloudRate);
  }, [restaurant.id]);
  const commission = cloudRate ?? commissionFor(getStoredRestaurants().find(r => r.id === restaurant.id) as any);
  const netEarned = useMemo(() => restaurantNetEarned(rawOrders, commission), [rawOrders, commission]);
  const payoutSummary = useMemo(() => summarizeBalance(netEarned, payouts), [netEarned, payouts]);

  const requestPayout = (input: PayoutInput) =>
    createPayoutRequest(
      { entityType: 'restaurant', ownerUid: uid, entityId: restaurant.id, entityName: restaurant.name },
      input
    );

  const stats = useMemo(() => buildRestaurantStats(rawOrders, commission), [rawOrders, commission]);
  const maxRevenue = Math.max(...stats.last7.map(d => d.revenue), 1);
  const maxOrders = Math.max(...stats.last7.map(d => d.orders), 1);

  const downloadStatement = () => {
    const blob = new Blob([buildStatementCsv(rawOrders, commission)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foodio-statement-${restaurant.id || 'restaurant'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 animate-fadeIn">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Earnings & Analytics
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Real sales from your completed orders, your payouts, and your best-selling dishes.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadStatement}
            className="self-start sm:self-auto px-4 py-2 bg-[#111418] hover:bg-neutral-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
          >
            Export Statement (CSV)
          </button>
        </div>

        {/* Real payouts (Firestore) */}
        <PayoutPanel
          theme="light"
          summary={payoutSummary}
          payouts={payouts}
          earnedLabel={`Net earned ৳${netEarned.toLocaleString()} (after ${commission}% commission)`}
          defaultPhone={restaurant.phone}
          onSubmit={requestPayout}
        />

        {/* Revenue overview (real, from completed orders) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-1">
            <span className="text-[11px] font-bold text-neutral-400 uppercase">Today's Revenue</span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#FF3B14]">৳{stats.todayRevenue.toLocaleString()}</div>
            <div className="text-[11px] text-neutral-500">
              {stats.yesterdayRevenue > 0
                ? `${stats.todayRevenue >= stats.yesterdayRevenue ? '↑' : '↓'} ${Math.abs(
                    Math.round(((stats.todayRevenue - stats.yesterdayRevenue) / stats.yesterdayRevenue) * 100)
                  )}% vs yesterday`
                : 'No sales yesterday'}
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-1">
            <span className="text-[11px] font-bold text-neutral-400 uppercase">Last 7 Days</span>
            <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">৳{stats.weekRevenue.toLocaleString()}</div>
            <div className="text-[11px] text-neutral-500">{stats.weekOrders} orders completed</div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-1">
            <span className="text-[11px] font-bold text-neutral-400 uppercase">This Month (Net)</span>
            <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">৳{stats.monthNet.toLocaleString()}</div>
            <div className="text-[11px] text-neutral-500">After {commission}% commission</div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-1">
            <span className="text-[11px] font-bold text-neutral-400 uppercase">Completed Orders</span>
            <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">{stats.completedCount}</div>
            <div className="text-[11px] text-neutral-500">
              {stats.completionRate === null ? 'No finished orders yet' : `${stats.completionRate}% completion rate`}
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-bold text-neutral-400 uppercase">Avg Order Value</span>
            <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">৳{stats.avgOrderValue}</div>
            <div className="text-[11px] text-neutral-500">Food sales per completed order</div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div>
                <h3 className="font-extrabold text-sm text-neutral-900">Daily Revenue (Last 7 Days)</h3>
                <span className="text-[11px] text-neutral-400">Food sales of completed orders (৳)</span>
              </div>
              <span className="text-xs font-bold text-[#FF3B14]">Total: ৳{stats.weekRevenue.toLocaleString()}</span>
            </div>
            <div className="h-52 flex items-end justify-between gap-3 pt-4 px-2">
              {stats.last7.map(item => {
                const heightPct = item.revenue > 0 ? Math.max(6, Math.round((item.revenue / maxRevenue) * 100)) : 3;
                return (
                  <div key={item.date} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                    <div className="text-[10px] font-bold text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity">৳{item.revenue}</div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[36px] rounded-t-xl bg-gradient-to-t from-orange-600 to-[#FF3B14] hover:brightness-110 transition-all"
                    />
                    <span className="text-[11px] font-bold text-neutral-600">{item.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div>
                <h3 className="font-extrabold text-sm text-neutral-900">Daily Order Volume</h3>
                <span className="text-[11px] text-neutral-400">Completed orders per day</span>
              </div>
              <span className="text-xs font-bold text-neutral-900">Avg: {(stats.weekOrders / 7).toFixed(1)} / day</span>
            </div>
            <div className="h-52 flex items-end justify-between gap-3 pt-4 px-2">
              {stats.last7.map(item => {
                const heightPct = item.orders > 0 ? Math.max(6, Math.round((item.orders / maxOrders) * 100)) : 3;
                return (
                  <div key={item.date} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                    <div className="text-[10px] font-bold text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity">{item.orders}</div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[36px] rounded-t-xl bg-gradient-to-t from-neutral-800 to-neutral-700 hover:bg-[#111418] transition-all"
                    />
                    <span className="text-[11px] font-bold text-neutral-600">{item.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top sellers (last 30 days, completed orders) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          <div className="pb-3 border-b border-neutral-100">
            <h3 className="font-extrabold text-sm text-neutral-900">Top-Selling Menu Items</h3>
            <p className="text-xs text-neutral-400">Best sellers from your completed orders in the last 30 days.</p>
          </div>

          {stats.topItems.length === 0 ? (
            <p className="text-xs text-neutral-400">No completed orders yet. Your best sellers will show up here.</p>
          ) : (
            <div className="divide-y divide-neutral-100 text-xs">
              {stats.topItems.map((dish, i) => (
                <div key={dish.name} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-[#FF3B14] font-bold text-xs flex items-center justify-center font-mono">
                      {i + 1}
                    </span>
                    <div>
                      <strong className="text-neutral-900 text-sm">{dish.name}</strong>
                      <div className="text-neutral-400 text-[11px]">{dish.count} sold</div>
                    </div>
                  </div>
                  <span className="font-extrabold text-neutral-900 text-sm">৳{dish.revenue.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PartnerLayout>
  );
};
