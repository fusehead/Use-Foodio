/**
 * Foodio order status push (customer APK).
 *
 * Tells the customer's phone when their order moves forward, even when the app is closed:
 *   accepted        "Restaurant accepted your order"
 *   rider_assigned  "<rider> is on the way to the restaurant"
 *   on_the_way      "Your food is on the way"
 *   arrived         "Your rider has arrived"
 *   delivered       "Delivered - enjoy! Tap to rate"
 *   cancelled       "Your order was cancelled"
 * Each step is sent at most ONCE per order, never backwards (a stage that is already behind is skipped).
 * The phone is found through `fcmTokens` (app == customer, uid == the order's customerId). Each new message replaces
 * the previous one of the same order (same tag), so the phone shows one notification per order, not a pile.
 *
 * Run next to worker.js (same serviceAccountKey.json):   node order-status-push.js
 *   pm2 start order-status-push.js --name foodio-status && pm2 save
 *
 * It only looks at orders changed in the last 24 h when it starts, and it never sends old history after a restart:
 * orders that were already further along (and not touched for 10 minutes) are only recorded, not announced.
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const messaging = getMessaging();

const CHANNEL_ID = 'foodio_default'; // the customer app creates this channel
const STALE_MS = 10 * 60_000;
const DEAD_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

// rank = order of the steps; 'preparing' and 'ready' are not announced (they would only be noise)
const RANK = { accepted: 1, rider_assigned: 2, on_the_way: 3, arrived: 4, delivered: 5, cancelled: 9 };

function stageOf(o) {
  if (o.restaurantStatus === 'cancelled' || o.status === 'CANCELLED') return 'cancelled';
  if (o.deliveryStatus === 'DELIVERED' || o.restaurantStatus === 'completed' || o.status === 'DELIVERED') return 'delivered';
  if (o.deliveryStatus === 'ARRIVED_AT_CUSTOMER') return 'arrived';
  if (o.deliveryStatus === 'PICKED_UP' || o.deliveryStatus === 'HEADING_TO_CUSTOMER' || o.restaurantStatus === 'picked_up') return 'on_the_way';
  if (['ACCEPTED', 'HEADING_TO_PICKUP', 'ARRIVED_AT_RESTAURANT'].includes(o.deliveryStatus)) return 'rider_assigned';
  if (['accepted', 'preparing', 'ready'].includes(o.restaurantStatus)) return 'accepted';
  return 'placed'; // no push
}

function message(stage, o, id) {
  const rest = o.restaurantName || 'The restaurant';
  const rider = o.rider?.name ? o.rider.name.split(' ')[0] : 'Your rider';
  switch (stage) {
    case 'accepted':
      return { title: '✅ Order accepted', body: `${rest} accepted your order #${id} and is preparing it.` };
    case 'rider_assigned':
      return { title: '🛵 Rider assigned', body: `${rider} is on the way to ${rest} to pick up your order #${id}.` };
    case 'on_the_way':
      return { title: '🍔 Your food is on the way', body: `${rider} picked up order #${id} and is heading to you. Track it live in the app.` };
    case 'arrived':
      return { title: '📍 Your rider has arrived', body: `${rider} is at your address with order #${id}.` };
    case 'delivered':
      return { title: '🎉 Delivered. Enjoy your meal!', body: `Order #${id} was delivered. Tap to rate ${rest}.` };
    case 'cancelled':
      return { title: '❌ Order cancelled', body: `Your order #${id} was cancelled${o.cancelReason ? `: ${o.cancelReason}` : '.'}` };
    default:
      return null;
  }
}

const lastRank = new Map(); // orderId -> highest rank already announced (kept in memory, saved in orderPushState)

async function loadRank(id) {
  if (lastRank.has(id)) return lastRank.get(id);
  const s = await db.collection('orderPushState').doc(id).get();
  const r = s.exists ? Number(s.data().rank) || 0 : -1; // -1 = never seen
  lastRank.set(id, r);
  return r;
}

async function handle(doc, firstLoad) {
  const o = doc.data();
  const id = doc.id;
  const stage = stageOf(o);
  const rank = RANK[stage] || 0;
  if (!o.customerId) return;

  let seen = await loadRank(id);
  if (seen === -1) {
    // First time this order is seen by the worker
    const age = Date.now() - (o.updatedAt || o.createdAtMs || 0);
    if (firstLoad && age > STALE_MS) {
      // history from before the worker started: record only, do not announce
      lastRank.set(id, rank);
      await db.collection('orderPushState').doc(id).set({ rank, at: Date.now(), silent: true });
      return;
    }
    seen = 0;
  }
  if (rank === 0 || rank <= seen) return;

  // Claim this step in a transaction so two workers (or a restart) never announce it twice.
  const ref = db.collection('orderPushState').doc(id);
  const claimed = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    const have = cur.exists ? Number(cur.data().rank) || 0 : 0;
    if (rank <= have) return false;
    tx.set(ref, { rank, stage, at: Date.now(), customerId: o.customerId });
    return true;
  });
  lastRank.set(id, Math.max(seen, rank));
  if (!claimed) return;

  const msg = message(stage, o, id);
  if (!msg) return;
  const snap = await db.collection('fcmTokens').where('app', '==', 'customer').where('uid', '==', String(o.customerId)).get();
  const tokens = snap.docs.map(d => d.id);
  if (tokens.length === 0) return;
  const res = await messaging.sendEachForMulticast({
    tokens,
    notification: { title: msg.title, body: msg.body },
    data: {
      type: 'order',
      link: stage === 'delivered' || stage === 'cancelled' ? `/account/orders/${id}` : `/account/orders/${id}/track`,
      broadcastId: `order-${id}-${stage}`,
    },
    android: {
      priority: 'high',
      notification: { channelId: CHANNEL_ID, sound: 'default', tag: `order-${id}` },
    },
  });
  await Promise.all(
    res.responses.map((r, i) =>
      !r.success && DEAD_TOKEN_ERRORS.has(r.error?.code) ? db.collection('fcmTokens').doc(tokens[i]).delete().catch(() => {}) : null
    )
  );
  console.log(`[${new Date().toISOString()}] order ${id} -> ${stage}: ${res.successCount} ok, ${res.failureCount} failed`);
}

let first = true;
db.collection('orders')
  .where('updatedAt', '>', Date.now() - 24 * 3600_000)
  .onSnapshot(
    async snap => {
      const firstLoad = first;
      first = false;
      for (const change of snap.docChanges()) {
        if (change.type === 'removed') continue;
        await handle(change.doc, firstLoad).catch(e => console.error('status push failed for', change.doc.id, e));
      }
    },
    err => console.error('orders listener error:', err)
  );
console.log('Foodio order status push running. Waiting for order changes...');
