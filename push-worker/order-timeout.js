/**
 * Foodio order accept timeout.
 *
 * A customer's order that the restaurant has NOT accepted or rejected within the time set in Admin -> Settings -> Orders
 * ("Order acceptance timeout", default 5 minutes) is cancelled automatically, so the customer is never left waiting:
 *   - order: restaurantStatus = cancelled, status = CANCELLED, cancelReason "The restaurant did not respond in time",
 *            autoCancelled = true  (shown in the admin dashboard)
 *   - an online-paid order is marked refundDue = true (the admin dashboard lists it until the money is returned by hand)
 *   - a promo code used on the order is given back to the customer (it was not their fault)
 *   - the customer gets "Order cancelled" on their phone from order-status-push.js (keep that worker running too)
 *
 * Run next to worker.js (same serviceAccountKey.json):   node order-timeout.js
 *   pm2 start order-timeout.js --name foodio-timeout && pm2 save
 *
 * Optional environment variables:
 *   DEFAULT_TIMEOUT_MIN  used when the admin has not saved a setting (5)
 *   MAX_AGE_MIN          orders older than this are left alone for the admin to handle (120), so a restart never cancels old history
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();

const DEFAULT_TIMEOUT_MIN = Number(process.env.DEFAULT_TIMEOUT_MIN || 5);
const MAX_AGE_MS = Number(process.env.MAX_AGE_MIN || 120) * 60_000;
const promoKey = raw => String(raw || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
const nowTime = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });

let timeoutMin = DEFAULT_TIMEOUT_MIN;
db.collection('adminConfig').doc('platform').onSnapshot(
  snap => {
    const v = Number(snap.exists ? snap.data()?.orders?.orderAcceptanceTimeoutMins : NaN);
    timeoutMin = Number.isFinite(v) && v >= 1 && v <= 120 ? v : DEFAULT_TIMEOUT_MIN;
    console.log(`Order acceptance timeout is ${timeoutMin} min.`);
  },
  err => console.error('settings listener error:', err)
);

const waiting = new Map(); // orderId -> order data (restaurantStatus == 'new')
// The order's own time (createdAtMs) comes from the CUSTOMER'S PHONE clock, which can be wrong. The wait is therefore counted from
// the moment this server first saw the order as 'new' (a second after it was placed). createdAtMs is only used to skip old history.
const firstSeen = new Map();
db.collection('orders')
  .where('restaurantStatus', '==', 'new')
  .onSnapshot(
    snap => {
      const ids = new Set();
      snap.docs.forEach(d => {
        ids.add(d.id);
        waiting.set(d.id, d.data());
        if (!firstSeen.has(d.id)) firstSeen.set(d.id, Date.now());
      });
      for (const id of [...waiting.keys()])
        if (!ids.has(id)) {
          waiting.delete(id); // accepted / rejected: leave it alone
          firstSeen.delete(id);
        }
      tick().catch(console.error);
    },
    err => console.error('orders listener error:', err)
  );

async function releasePromo(o) {
  const code = promoKey(o.promoCode);
  const uid = String(o.customerId || '');
  if (!code || !uid) return;
  const usageRef = db.collection('promoUsage').doc(`${uid}_${code}`);
  const statsRef = db.collection('promoStats').doc(code);
  await db.runTransaction(async tx => {
    const usage = await tx.get(usageRef);
    if (!usage.exists) return;
    const stats = await tx.get(statsRef);
    tx.delete(usageRef);
    const count = stats.exists ? Number(stats.data().count) || 0 : 0;
    if (count > 0) tx.set(statsRef, { count: count - 1, updatedAt: Date.now() });
  });
}

async function autoCancel(id) {
  const ref = db.collection('orders').doc(id);
  const cancelled = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    if (!cur.exists) return null;
    const o = cur.data();
    if (o.restaurantStatus !== 'new') return null; // the restaurant answered a moment ago
    const paidOnline = String(o.paymentMethod || '').toLowerCase() === 'online';
    tx.update(ref, {
      restaurantStatus: 'cancelled',
      status: 'CANCELLED',
      deliveryStatus: 'NONE',
      cancelReason: 'The restaurant did not respond in time',
      cancelledBy: 'system',
      autoCancelled: true,
      cancelledAt: Date.now(),
      updatedAt: Date.now(),
      ...(paidOnline ? { refundDue: true } : {}),
      'timeline.cancelled': nowTime(),
    });
    return o;
  });
  if (!cancelled) return;
  await db.collection('dispatch').doc(id).update({ open: false, updatedAt: Date.now() }).catch(() => {});
  await releasePromo(cancelled).catch(e => console.error('promo release failed for', id, e));
  console.log(`[${new Date().toISOString()}] order ${id} auto-cancelled (restaurant ${cancelled.restaurantId}, ${timeoutMin} min timeout)`);
}

let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const now = Date.now();
    for (const [id, o] of waiting) {
      const created = typeof o.createdAtMs === 'number' ? o.createdAtMs : 0;
      if (created && now - created > MAX_AGE_MS) continue; // old history: the admin handles it
      const waited = now - (firstSeen.get(id) || now);
      if (waited < timeoutMin * 60_000) continue;
      waiting.delete(id);
      firstSeen.delete(id);
      await autoCancel(id).catch(e => console.error('auto-cancel failed for', id, e));
    }
  } finally {
    busy = false;
  }
}
setInterval(() => tick().catch(console.error), 10_000);
console.log('Foodio order timeout worker running.');
