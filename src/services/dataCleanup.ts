/**
 * Test-data cleanup (Super Admin only): removes old TEST orders and everything that hangs on them, so the money pages
 * (Settlements, Revenue, Payments, Dashboard) start clean before launch.
 *
 * Safety: nothing is deleted by `buildCleanupPlan` (it only counts). `runCleanup` deletes exactly the plan that was shown.
 * It NEVER touches: restaurants, riders, customers, staff, menus, offers, commission rates, settings.
 *
 * Deleted together with an order: its chat messages (rider + restaurant threads), the rider's earning, the rider review, the restaurant
 * review, the dispatch card, and (optional) the promo code the order used, which is given back (usage removed, counter -1).
 * Payout requests are only deleted when asked (they are money records).
 */
import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

export type CleanupScope = 'all' | 'unfinished';

export interface CleanupFilter {
  /** orders created BEFORE this moment (ms) */
  before: number;
  /** all = every order before the moment · unfinished = keep the delivered (completed) ones */
  scope: CleanupScope;
  includePayouts: boolean;
  /** also delete the rider cash handover records created before that moment */
  includeHandovers?: boolean;
  releasePromos: boolean;
}

export interface CleanupPlan {
  filter: CleanupFilter;
  orders: any[];
  withoutDate: number;
  earningIds: string[];
  riderReviewIds: string[];
  restaurantReviewIds: string[];
  dispatchIds: string[];
  payoutIds: string[];
  handoverIds: string[];
  promoUsageIds: string[];
  promoCountByCode: Record<string, number>;
}

const ids = async (name: string): Promise<{ id: string; data: any }[]> =>
  (await getDocs(collection(db, name))).docs.map(d => ({ id: d.id, data: d.data() }));

const MIN_AGE_MS = 60 * 60 * 1000; // never touch anything from the last hour

export async function buildCleanupPlan(filter: CleanupFilter): Promise<CleanupPlan> {
  const before = Math.min(filter.before, Date.now() - MIN_AGE_MS);
  const all = await ids('orders');
  const picked = all.filter(({ data }) => {
    const t = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0; // no time = an old record from before orders had one
    if (t >= before) return false;
    if (filter.scope === 'unfinished' && data.restaurantStatus === 'completed') return false;
    return true;
  });
  const orderIds = new Set(picked.map(p => p.id));
  const orders = picked.map(p => ({ ...p.data, id: p.data.id || p.id, _docId: p.id }));

  const [earn, riderRev, restRev, dispatch] = await Promise.all([
    ids('riderEarnings'),
    ids('riderReviews'),
    ids('restaurantReviews'),
    ids('dispatch'),
  ]);
  const earningIds = earn.filter(e => orderIds.has(e.id) || orderIds.has(String(e.data.orderId))).map(e => e.id);
  const riderReviewIds = riderRev.filter(e => orderIds.has(e.id)).map(e => e.id);
  const restaurantReviewIds = restRev.filter(e => orderIds.has(e.id)).map(e => e.id);
  const dispatchIds = dispatch.filter(e => orderIds.has(e.id)).map(e => e.id);

  let payoutIds: string[] = [];
  if (filter.includePayouts) {
    const pay = await ids('payoutRequests');
    payoutIds = pay.filter(p => (typeof p.data.createdAt === 'number' ? p.data.createdAt : 0) < before).map(p => p.id);
  }

  let handoverIds: string[] = [];
  if (filter.includeHandovers) {
    const hs = await ids('cashHandovers');
    handoverIds = hs.filter(h => (typeof h.data.createdAt === 'number' ? h.data.createdAt : 0) < before).map(h => h.id);
  }

  let promoUsageIds: string[] = [];
  const promoCountByCode: Record<string, number> = {};
  if (filter.releasePromos) {
    const usage = await ids('promoUsage');
    usage
      .filter(u => orderIds.has(String(u.data.orderRef)))
      .forEach(u => {
        promoUsageIds.push(u.id);
        const code = String(u.data.code || '');
        if (code) promoCountByCode[code] = (promoCountByCode[code] || 0) + 1;
      });
  }

  return {
    filter: { ...filter, before },
    orders,
    withoutDate: orders.filter(o => typeof o.createdAtMs !== 'number').length,
    earningIds,
    riderReviewIds,
    restaurantReviewIds,
    dispatchIds,
    payoutIds,
    handoverIds,
    promoUsageIds,
    promoCountByCode,
  };
}

/** A JSON copy of everything the plan would delete (keep it: it is the only way back). */
export function backupJson(plan: CleanupPlan): string {
  return JSON.stringify(
    {
      madeAt: new Date().toISOString(),
      note: 'Backup of the orders removed by Foodio Test Data Cleanup (order documents only).',
      filter: plan.filter,
      counts: {
        orders: plan.orders.length,
        riderEarnings: plan.earningIds.length,
        riderReviews: plan.riderReviewIds.length,
        restaurantReviews: plan.restaurantReviewIds.length,
        dispatch: plan.dispatchIds.length,
        payoutRequests: plan.payoutIds.length,
        cashHandovers: plan.handoverIds.length,
        promoUsage: plan.promoUsageIds.length,
      },
      orders: plan.orders,
    },
    null,
    2
  );
}

async function deleteMany(refs: ReturnType<typeof doc>[], onStep: () => void): Promise<void> {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach(r => batch.delete(r));
    await batch.commit();
    onStep();
  }
}

export interface CleanupResult {
  orders: number;
  chatMessages: number;
  other: number;
}

export async function runCleanup(plan: CleanupPlan, onProgress: (text: string) => void): Promise<CleanupResult> {
  let chatMessages = 0;
  let other = 0;

  // 1) chat messages of those orders (both threads)
  onProgress('Removing chat messages...');
  const chatRefs: ReturnType<typeof doc>[] = [];
  for (const o of plan.orders) {
    for (const thread of ['messages', 'restaurantChat', 'private']) {
      const snap = await getDocs(collection(db, 'orders', o._docId, thread));
      snap.docs.forEach(d => chatRefs.push(d.ref));
    }
  }
  chatMessages = chatRefs.length;
  await deleteMany(chatRefs, () => {});

  // 2) promo codes given back: counter -1 first, then the usage record
  const codes = Object.keys(plan.promoCountByCode);
  if (codes.length > 0) {
    onProgress('Giving promo codes back...');
    for (const code of codes) {
      const ref = doc(db, 'promoStats', code);
      const cur = await getDoc(ref);
      const n = cur.exists() ? Number((cur.data() as any).count) || 0 : 0;
      if (cur.exists()) await setDoc(ref, { count: Math.max(0, n - plan.promoCountByCode[code]), updatedAt: Date.now() });
    }
    await deleteMany(plan.promoUsageIds.map(id => doc(db, 'promoUsage', id)), () => {});
    other += plan.promoUsageIds.length;
  }

  // 3) everything that hangs on the orders
  onProgress('Removing earnings, reviews and dispatch cards...');
  const side = [
    ...plan.earningIds.map(id => doc(db, 'riderEarnings', id)),
    ...plan.riderReviewIds.map(id => doc(db, 'riderReviews', id)),
    ...plan.restaurantReviewIds.map(id => doc(db, 'restaurantReviews', id)),
    ...plan.dispatchIds.map(id => doc(db, 'dispatch', id)),
    ...plan.payoutIds.map(id => doc(db, 'payoutRequests', id)),
    ...plan.handoverIds.map(id => doc(db, 'cashHandovers', id)),
  ];
  await deleteMany(side, () => {});
  other += side.length;

  // 4) the orders themselves, last (if anything above failed, the orders are still there and the tool can be run again)
  onProgress('Removing orders...');
  const orderRefs = plan.orders.map(o => doc(db, 'orders', o._docId));
  for (let i = 0; i < orderRefs.length; i += 400) {
    await deleteMany(orderRefs.slice(i, i + 400), () => {});
    onProgress(`Removing orders... ${Math.min(i + 400, orderRefs.length)} / ${orderRefs.length}`);
  }

  return { orders: orderRefs.length, chatMessages, other };
}
