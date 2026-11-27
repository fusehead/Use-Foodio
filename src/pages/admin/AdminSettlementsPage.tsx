import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { subscribeToOrders } from '../../services/firebase';
import { subscribeAllRiderEarnings } from '../../services/riderEarnings';
import { PayoutRequest, subscribeAllPayouts, summarizeBalance } from '../../services/payouts';
import { orderLedger } from '../../services/ledger';
import { useRateResolver } from '../../context/useRateResolver';
import { Bike, Building2, CheckCircle2, Clock, DollarSign, Search, Wallet } from 'lucide-react';

/**
 * Settlements = the live money ledger. Everything is computed from Firestore:
 *  - restaurants: completed orders' food sales, minus the restaurant's commission
 *  - riders: their recorded trip earnings (no commission)
 *  - payouts: requests the admin has paid / is still holding (see Payout Requests)
 */
interface LedgerRow {
  id: string;
  name: string;
  type: 'Restaurant' | 'Rider';
  orders: number;
  gross: number;
  commission: number;
  promoCost: number;
  net: number;
  paid: number;
  pending: number;
  available: number;
}

const fmt = (n: number) => `৳${n.toLocaleString()}`;

export const AdminSettlementsPage: React.FC = () => {
  const { restaurants, riders } = useAdmin();
  const { rateFor } = useRateResolver();

  const [rawOrders, setRawOrders] = useState<any[]>([]);
  const [riderEarnings, setRiderEarnings] = useState<{ riderId: string; total: number }[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [tab, setTab] = useState<'restaurants' | 'riders'>('restaurants');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const u1 = subscribeToOrders(setRawOrders);
    const u2 = subscribeAllRiderEarnings(r => setRiderEarnings(r as any));
    const u3 = subscribeAllPayouts(setPayouts);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const restaurantRows: LedgerRow[] = useMemo(
    () =>
      restaurants.map(r => {
        const rate = rateFor(r.id);
        const done = rawOrders.filter(o => o.restaurantId === r.id && o.restaurantStatus === 'completed');
        const led = done.map(o => orderLedger(o, rate));
        const gross = led.reduce((s, l) => s + l.foodSales, 0);
        const net = led.reduce((s, l) => s + l.restaurantPayable, 0);
        const commission = led.reduce((s, l) => s + l.commission, 0);
        const promoCost = led.reduce((s, l) => s + l.promoCost, 0);
        const mine = payouts.filter(p => p.entityType === 'restaurant' && p.entityId === r.id);
        const b = summarizeBalance(net, mine);
        return { id: r.id, name: r.name, type: 'Restaurant', orders: done.length, gross, commission, promoCost, net, paid: b.paid, pending: b.pending, available: b.available };
      }),
    [restaurants, rawOrders, payouts, rateFor]
  );

  const riderRows: LedgerRow[] = useMemo(
    () =>
      riders.map(r => {
        const mine = riderEarnings.filter(e => e.riderId === r.id);
        const net = mine.reduce((s, e) => s + (Number(e.total) || 0), 0);
        const b = summarizeBalance(net, payouts.filter(p => p.entityType === 'rider' && p.entityId === r.id));
        return { id: r.id, name: r.name, type: 'Rider', orders: mine.length, gross: net, commission: 0, promoCost: 0, net, paid: b.paid, pending: b.pending, available: b.available };
      }),
    [riders, riderEarnings, payouts]
  );

  const allRows = [...restaurantRows, ...riderRows];
  const rows = (tab === 'restaurants' ? restaurantRows : riderRows).filter(r => {
    const q = search.trim().toLowerCase();
    return !q || r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q);
  });

  const totalCommission = restaurantRows.reduce((s, r) => s + r.commission, 0);
  const totalPromo = restaurantRows.reduce((s, r) => s + r.promoCost, 0);
  const totalNetCommission = totalCommission - totalPromo;
  const totalGross = restaurantRows.reduce((s, r) => s + r.gross, 0);
  const totalPaid = allRows.reduce((s, r) => s + r.paid, 0);
  const totalPending = allRows.reduce((s, r) => s + r.pending, 0);
  const totalOwed = allRows.reduce((s, r) => s + r.net - r.paid, 0);
  const pendingCount = payouts.filter(p => p.status === 'pending').length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Settlements & Balances</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Live ledger of what Foodio owes each restaurant and rider, built from completed orders, trip earnings and payouts.
            </p>
          </div>
          <Link
            to="/admin/payouts"
            className="px-3.5 py-2 bg-[#FF3B14] hover:bg-[#e63412] rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
          >
            <Wallet className="w-4 h-4" />
            Payout Requests{pendingCount > 0 ? ` (${pendingCount} pending)` : ''}
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Owed</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400">{fmt(totalOwed)}</p>
            <span className="text-[10px] text-neutral-400">Earned by partners, not yet paid out</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Requested</span>
              <Clock className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-black text-white">{fmt(totalPending)}</p>
            <span className="text-[10px] text-neutral-400">{pendingCount} waiting for you</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Paid Out</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">{fmt(totalPaid)}</p>
            <span className="text-[10px] text-emerald-400">Marked paid</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider">Net Commission</span>
              <Building2 className="w-4 h-4 text-sky-400" />
            </div>
            <p className={`text-2xl font-black ${totalNetCommission < 0 ? 'text-red-400' : 'text-white'}`}>{totalNetCommission < 0 ? '-' : ''}{fmt(Math.abs(totalNetCommission))}</p>
            <span className="text-[10px] text-neutral-400">
              {totalGross > 0 ? `Commission ${fmt(totalCommission)} - promos ${fmt(totalPromo)}` : 'No completed orders yet'}
            </span>
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            {([
              ['restaurants', 'Restaurants', Building2],
              ['riders', 'Riders', Bike],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer ${
                  tab === id ? 'bg-[#FF3B14] text-white' : 'bg-neutral-950 text-neutral-400 border border-neutral-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
          <div className="relative text-xs">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              placeholder="Search by name or ID…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]"
            />
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-neutral-950/80 border-b border-neutral-800 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">{tab === 'restaurants' ? 'Restaurant' : 'Rider'}</th>
                  <th className="py-3.5 px-4">{tab === 'restaurants' ? 'Orders' : 'Trips'}</th>
                  {tab === 'restaurants' && <th className="py-3.5 px-4">Food Sales</th>}
                  {tab === 'restaurants' && <th className="py-3.5 px-4">Commission</th>}
                  <th className="py-3.5 px-4">Net Earned</th>
                  <th className="py-3.5 px-4">Paid Out</th>
                  <th className="py-3.5 px-4">Requested</th>
                  <th className="py-3.5 px-4 text-white">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-neutral-500">
                      Nothing to show yet.
                    </td>
                  </tr>
                ) : (
                  rows.map(r => (
                    <tr key={r.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">{r.name}</p>
                        <p className="text-[10px] font-mono text-neutral-500">{r.id}</p>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300">{r.orders}</td>
                      {tab === 'restaurants' && <td className="py-3.5 px-4 text-white">{fmt(r.gross)}</td>}
                      {tab === 'restaurants' && <td className="py-3.5 px-4 text-neutral-400">{r.commission > 0 ? `-${fmt(r.commission)}` : '৳0'}</td>}
                      <td className="py-3.5 px-4 text-white font-medium">{fmt(r.net)}</td>
                      <td className="py-3.5 px-4 text-neutral-300">{fmt(r.paid)}</td>
                      <td className="py-3.5 px-4 text-amber-400">{fmt(r.pending)}</td>
                      <td className="py-3.5 px-4 font-black text-emerald-400 text-sm">{fmt(r.available)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
