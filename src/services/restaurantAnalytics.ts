/**
 * Real restaurant analytics, computed from the Firestore `orders` documents (no demo numbers).
 * Revenue = food subtotal of COMPLETED orders (restaurantStatus === 'completed'), dated by the day the
 * order was completed (completedAt, falling back to the last update for orders finished before this field existed).
 */
import { localDateKey } from './riderEarnings';
import { orderLedger } from './ledger';

export interface DayBucket {
  day: string;
  date: string;
  revenue: number;
  orders: number;
}

export interface TopItem {
  name: string;
  count: number;
  revenue: number;
}

export interface RestaurantStats {
  todayRevenue: number;
  yesterdayRevenue: number;
  weekRevenue: number;
  weekOrders: number;
  last7: DayBucket[];
  monthNet: number;
  completedCount: number;
  cancelledCount: number;
  completionRate: number | null; // % or null when there are no finished orders yet
  avgOrderValue: number;
  topItems: TopItem[];
}

export const completedAtMs = (o: any): number => Number(o.completedAt) || Number(o.updatedAt) || 0;

const sub = (o: any) => Number(o.subtotal) || 0;

export function buildRestaurantStats(rawOrders: any[], commissionPercent: number): RestaurantStats {
  const completed = rawOrders.filter(o => o.restaurantStatus === 'completed');
  const cancelled = rawOrders.filter(o => o.restaurantStatus === 'cancelled');
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const byDate = new Map<string, { revenue: number; orders: number }>();
  for (const o of completed) {
    const key = localDateKey(new Date(completedAtMs(o)));
    const cur = byDate.get(key) || { revenue: 0, orders: 0 };
    cur.revenue += sub(o);
    cur.orders += 1;
    byDate.set(key, cur);
  }

  const last7: DayBucket[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = localDateKey(d);
    const b = byDate.get(key);
    last7.push({ day: names[d.getDay()], date: key, revenue: b?.revenue || 0, orders: b?.orders || 0 });
  }

  const now = new Date();
  const monthPrefix = localDateKey(now).slice(0, 7);
  const monthNet = completed
    .filter(o => localDateKey(new Date(completedAtMs(o))).startsWith(monthPrefix))
    .reduce((s, o) => s + orderLedger(o, commissionPercent).restaurantPayable, 0);

  const since30 = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const items = new Map<string, TopItem>();
  for (const o of completed) {
    if (completedAtMs(o) < since30) continue;
    for (const it of o.items || []) {
      const name = it.item?.name || it.name || 'Item';
      const qty = Number(it.quantity) || 1;
      const price = Number(it.item?.price ?? it.price) || 0;
      const cur = items.get(name) || { name, count: 0, revenue: 0 };
      cur.count += qty;
      cur.revenue += qty * price;
      items.set(name, cur);
    }
  }

  const finished = completed.length + cancelled.length;
  const totalGross = completed.reduce((s, o) => s + sub(o), 0);

  return {
    todayRevenue: last7[6].revenue,
    yesterdayRevenue: last7[5].revenue,
    weekRevenue: last7.reduce((s, d) => s + d.revenue, 0),
    weekOrders: last7.reduce((s, d) => s + d.orders, 0),
    last7,
    monthNet,
    completedCount: completed.length,
    cancelledCount: cancelled.length,
    completionRate: finished > 0 ? Math.round((completed.length / finished) * 1000) / 10 : null,
    avgOrderValue: completed.length > 0 ? Math.round(totalGross / completed.length) : 0,
    topItems: [...items.values()].sort((a, b) => b.count - a.count).slice(0, 5),
  };
}

/** CSV of completed orders (date, order, sales, commission, net) for the restaurant's own records. */
export function buildStatementCsv(rawOrders: any[], commissionPercent: number): string {
  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [['Date', 'Order', 'Food sales (BDT)', `Commission ${commissionPercent}% (BDT)`, 'Net (BDT)'].map(q).join(',')];
  rawOrders
    .filter(o => o.restaurantStatus === 'completed')
    .sort((a, b) => completedAtMs(b) - completedAtMs(a))
    .forEach(o => {
      const l = orderLedger(o, commissionPercent);
      const gross = l.foodSales;
      const net = l.restaurantPayable;
      lines.push(
        [localDateKey(new Date(completedAtMs(o))), o.id || o.orderNumber || '', gross, gross - net, net].map(q).join(',')
      );
    });
  return lines.join('\n');
}
