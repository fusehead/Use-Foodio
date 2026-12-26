import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { useRateResolver } from '../../context/useRateResolver';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { computeAdminStats } from '../../services/adminStats';
import { orderLedger } from '../../services/ledger';
import { isValidRate, saveCommissionRate } from '../../services/commissionRates';
import { subscribeAllRiderEarnings } from '../../services/riderEarnings';
import { Bike, DollarSign, Save, Store, Tag, TrendingUp } from 'lucide-react';

/**
 * Platform Revenue = Foodio's own money, in one place (built only from COMPLETED orders):
 *   commission earned - promo cost = net commission
 * Promos are paid by Foodio, so they come out of the commission (a restaurant's earning never changes because of a promo).
 * The formula is in services/ledger.ts and is the same one the Dashboard, Reports, Settlements and the restaurant portal use.
 */
const DAY = 24 * 60 * 60 * 1000;
const fmt = (n: number) => `${n < 0 ? '-' : ''}৳${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const netColor = (n: number) => (n < 0 ? 'text-red-400' : 'text-emerald-400');

type Range = 'TODAY' | '7D' | '30D';

export const AdminPlatformRevenuePage: React.FC = () => {
  const { orders, restaurants, updateRestaurant } = useAdmin();
  const { rateFor } = useRateResolver();

  const [range, setRange] = useState<Range>('7D');
  const [riderPay, setRiderPay] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState('');
  const [rateMsg, setRateMsg] = useState('');

  // What riders were really paid per order (rate card), to show the delivery side honestly.
  useEffect(
    () =>
      subscribeAllRiderEarnings(recs => {
        const m: Record<string, number> = {};
        (recs as any[]).forEach(r => {
          const id = r.orderId || r.id;
          if (id) m[id] = (m[id] || 0) + (Number(r.total) || 0);
        });
        setRiderPay(m);
      }),
    []
  );

  const days = range === 'TODAY' ? 1 : range === '30D' ? 30 : 7;
  const stats = useMemo(() => computeAdminStats(orders, rateFor, days), [orders, rateFor, days]);

  const rows = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const since = today.getTime() - (days - 1) * DAY;
    return orders
      .filter(o => o.completed === true && typeof o.createdAtMs === 'number' && o.createdAtMs >= since)
      .map(o => ({ o, l: orderLedger(o, rateFor(o.restaurant.id)) }));
  }, [orders, rateFor, days]);

  const deliveryCollected = rows.reduce((s, x) => s + x.l.deliveryFee, 0);
  const riderPaid = rows.reduce((s, x) => s + (riderPay[x.o.id] || 0), 0);
  const deliveryMargin = deliveryCollected - riderPaid;
  const overallProfit = stats.weekNetCommission + deliveryMargin;

  const promoRows = useMemo(() => {
    const m = new Map<string, { code: string; orders: number; promoCost: number; commission: number }>();
    rows.forEach(({ l }) => {
      if (l.promoCost <= 0) return;
      const code = l.promoCode || '(code not recorded)';
      const cur = m.get(code) || { code, orders: 0, promoCost: 0, commission: 0 };
      cur.orders += 1;
      cur.promoCost += l.promoCost;
      cur.commission += l.commission;
      m.set(code, cur);
    });
    return [...m.values()].sort((a, b) => b.promoCost - a.promoCost);
  }, [rows]);

  const restaurantRows = useMemo(
    () =>
      restaurants.map(r => {
        const mine = rows.filter(x => x.o.restaurant.id === r.id);
        const foodSales = mine.reduce((s, x) => s + x.l.foodSales, 0);
        const commission = mine.reduce((s, x) => s + x.l.commission, 0);
        const promoCost = mine.reduce((s, x) => s + x.l.promoCost, 0);
        return { id: r.id, name: r.name, orders: mine.length, foodSales, commission, promoCost, net: commission - promoCost, rate: rateFor(r.id) };
      }),
    [restaurants, rows, rateFor]
  );

  const saveRate = async (id: string) => {
    const n = Number(draft[id]);
    if (!isValidRate(n)) {
      setRateMsg('Commission must be a number from 0 to 99.');
      return;
    }
    setSaving(id);
    setRateMsg('');
    try {
      await saveCommissionRate(id, n);
      updateRestaurant(id, { commissionRate: n });
      setDraft(d => {
        const c = { ...d };
        delete c[id];
        return c;
      });
      setRateMsg('Saved. Every screen now uses the new rate.');
    } catch (e: any) {
      setRateMsg(`Could not save: ${e?.message || 'make sure you are signed in as admin.'}`);
    } finally {
      setSaving('');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Platform Revenue</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Foodio's own money from completed orders: commission earned, minus the promos Foodio paid for.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-bold">
            {([
              ['TODAY', 'Today'],
              ['7D', '7 days'],
              ['30D', '30 days'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setRange(id)}
                className={`px-3 py-1.5 rounded-lg border ${
                  range === id ? 'bg-[#FF3B14] border-[#FF3B14] text-white' : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Main numbers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Food Sales</span>
              <DollarSign className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">{fmt(stats.weekFoodSales)}</p>
            <span className="text-[10px] text-neutral-400">{rows.length} completed orders</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Commission Earned</span>
              <TrendingUp className="w-4 h-4 text-[#FF3B14]" />
            </div>
            <p className="text-2xl font-black text-[#FF3B14]">{fmt(stats.weekCommission)}</p>
            <span className="text-[10px] text-neutral-400">Before promos</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Promo Cost</span>
              <Tag className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400">{fmt(stats.weekPromoCost)}</p>
            <span className="text-[10px] text-neutral-400">Paid by Foodio</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Net Commission</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <p className={`text-2xl font-black ${netColor(stats.weekNetCommission)}`}>{fmt(stats.weekNetCommission)}</p>
            <span className="text-[10px] text-neutral-400">Commission - promo cost</span>
          </div>
        </div>

        {/* Delivery side */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Bike className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Delivery side (not part of commission)</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Delivery fee charged</p>
              <p className="text-base font-black text-white mt-0.5">{fmt(deliveryCollected)}</p>
            </div>
            <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Rider pay recorded</p>
              <p className="text-base font-black text-white mt-0.5">{fmt(riderPaid)}</p>
            </div>
            <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Delivery margin</p>
              <p className={`text-base font-black mt-0.5 ${netColor(deliveryMargin)}`}>{fmt(deliveryMargin)}</p>
            </div>
            <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Overall (net + delivery)</p>
              <p className={`text-base font-black mt-0.5 ${netColor(overallProfit)}`}>{fmt(overallProfit)}</p>
            </div>
          </div>
          <p className="text-[10px] text-neutral-500 mt-2">
            Riders are paid a fixed rate (৳30 up to 6 km, ৳40 over 6 km), the customer pays the restaurant's delivery fee. A free-delivery promo is
            already counted in Promo Cost, so the overall figure is Foodio's real result.
          </p>
        </div>

        {/* Day by day */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-white">Day by day</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3">Day</th>
                  <th className="pb-3">Food sales</th>
                  <th className="pb-3">Commission</th>
                  <th className="pb-3">Promo cost</th>
                  <th className="pb-3 text-right">Net commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {stats.revenueDays.map(d => (
                  <tr key={d.day}>
                    <td className="py-2.5 font-bold text-white">{d.day}</td>
                    <td className="py-2.5 text-neutral-300">{fmt(d.foodSales)}</td>
                    <td className="py-2.5 text-[#FF3B14] font-semibold">{fmt(d.commission)}</td>
                    <td className="py-2.5 text-amber-400">{fmt(d.promoCost)}</td>
                    <td className={`py-2.5 text-right font-bold ${netColor(d.platformNet)}`}>{fmt(d.platformNet)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Promo by code */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Promo cost by code</h3>
            <Link to="/admin/offers" className="text-[11px] font-bold text-[#FF3B14]">
              Offers & Promos
            </Link>
          </div>
          {promoRows.length === 0 ? (
            <p className="text-xs text-neutral-500">No promo was used on a completed order in this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="pb-3">Code</th>
                    <th className="pb-3">Orders</th>
                    <th className="pb-3">Promo cost</th>
                    <th className="pb-3">Commission on these orders</th>
                    <th className="pb-3 text-right">Net on these orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {promoRows.map(p => (
                    <tr key={p.code}>
                      <td className="py-2.5 font-bold text-white">{p.code}</td>
                      <td className="py-2.5 text-neutral-300">{p.orders}</td>
                      <td className="py-2.5 text-amber-400">{fmt(p.promoCost)}</td>
                      <td className="py-2.5 text-neutral-300">{fmt(p.commission)}</td>
                      <td className={`py-2.5 text-right font-bold ${netColor(p.commission - p.promoCost)}`}>
                        {fmt(p.commission - p.promoCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* By restaurant + commission % editor */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">By restaurant and commission %</h3>
          </div>
          <p className="text-[10px] text-neutral-500">
            The % you save here is the one the restaurant sees in its own portal. It applies to all of that restaurant's orders,
            including earlier ones, so a change recalculates its past totals too.
          </p>
          {rateMsg && <p className="text-[11px] font-semibold text-amber-400">{rateMsg}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3">Restaurant</th>
                  <th className="pb-3">Commission %</th>
                  <th className="pb-3">Orders</th>
                  <th className="pb-3">Food sales</th>
                  <th className="pb-3">Commission</th>
                  <th className="pb-3">Promo cost</th>
                  <th className="pb-3 text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {restaurantRows.map(r => {
                  const dirty = draft[r.id] !== undefined && Number(draft[r.id]) !== r.rate;
                  return (
                    <tr key={r.id}>
                      <td className="py-2.5 font-bold text-white">{r.name}</td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={99}
                            step="0.5"
                            value={draft[r.id] ?? String(r.rate)}
                            onChange={e => setDraft(d => ({ ...d, [r.id]: e.target.value }))}
                            className="w-16 px-2 py-1 bg-neutral-950 border border-neutral-700 rounded-lg text-white text-xs"
                          />
                          <span className="text-neutral-500">%</span>
                          {dirty && (
                            <button
                              onClick={() => saveRate(r.id)}
                              disabled={saving === r.id}
                              className="px-2 py-1 bg-[#FF3B14] rounded-lg text-white font-bold flex items-center gap-1 disabled:opacity-50"
                            >
                              <Save className="w-3 h-3" /> Save
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-neutral-300">{r.orders}</td>
                      <td className="py-2.5 text-neutral-300">{fmt(r.foodSales)}</td>
                      <td className="py-2.5 text-[#FF3B14] font-semibold">{fmt(r.commission)}</td>
                      <td className="py-2.5 text-amber-400">{fmt(r.promoCost)}</td>
                      <td className={`py-2.5 text-right font-bold ${netColor(r.net)}`}>{fmt(r.net)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
