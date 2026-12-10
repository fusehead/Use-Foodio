/**
 * Foodio order alert worker (restaurant APK).
 *
 * When the restaurant app is closed or the phone is locked, the in-app sound can not ring. This worker pushes every NEW customer
 * order to the restaurant's phones through Firebase Cloud Messaging on the loud "foodio_orders" channel (long ding-dong alarm,
 * high priority, vibration), and RINGS AGAIN every REMIND_EVERY_SEC seconds (up to MAX_ALERTS times) until the restaurant accepts
 * or rejects the order. The reminder replaces the previous notification (same tag), so the phone never fills with copies.
 *
 * Run next to worker.js (same serviceAccountKey.json):   node order-alert.js
 *   pm2 start order-alert.js --name foodio-alert && pm2 save
 *
 * Optional environment variables:
 *   REMIND_EVERY_SEC  default 40     seconds between rings
 *   MAX_ALERTS        default 9      first ring + 8 reminders (about 5-6 minutes), then it stops
 *   MAX_AGE_MIN       default 20     orders older than this are never alerted (e.g. after a long server downtime)
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const messaging = getMessaging();

const CHANNEL_ID = 'foodio_orders'; // created by the restaurant app (services/pushNotifications.ts)
const SOUND = 'new_order'; // android-res/notif-res/raw/new_order.wav
const REMIND_EVERY_MS = Number(process.env.REMIND_EVERY_SEC || 40) * 1000;
const MAX_ALERTS = Number(process.env.MAX_ALERTS || 9);
const MAX_AGE_MS = Number(process.env.MAX_AGE_MIN || 20) * 60_000;
const DEAD_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

/** Orders that are still waiting for the restaurant: orderId -> order data (kept in step by the listener below). */
const waiting = new Map();

async function tokensOf(restaurantId) {
  const snap = await db.collection('fcmTokens').where('app', '==', 'restaurant').where('ownerId', '==', String(restaurantId)).get();
  return snap.docs.map(d => d.id);
}

async function ring(orderId, o, n) {
  const tokens = await tokensOf(o.restaurantId);
  if (tokens.length === 0) return;
  const first = n === 1;
  const res = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: first ? `🔔 New order #${orderId}` : `⏰ Order #${orderId} is still waiting`,
      body: `৳${Math.round(Number(o.total) || 0)} • ${o.customerName || 'Customer'} • open the app to accept`,
    },
    data: { type: 'order', link: `/partner/orders/${orderId}`, broadcastId: `order-${orderId}-${n}` },
    android: {
      priority: 'high',
      ttl: 120_000,
      notification: {
        channelId: CHANNEL_ID,
        sound: SOUND,
        tag: `order-${orderId}`, // each reminder replaces the last one and rings again
        defaultVibrateTimings: true,
        visibility: 'public',
        priority: 'max',
      },
    },
  });
  await Promise.all(
    res.responses.map((r, i) =>
      !r.success && DEAD_TOKEN_ERRORS.has(r.error?.code) ? db.collection('fcmTokens').doc(tokens[i]).delete().catch(() => {}) : null
    )
  );
  console.log(`[${new Date().toISOString()}] order ${orderId} ring #${n} -> ${res.successCount} ok, ${res.failureCount} failed`);
}

/** Claim the next ring in a transaction, so two workers (or a restart) never ring twice for the same moment. */
async function claimNext(orderId) {
  const ref = db.collection('orderAlerts').doc(orderId);
  return db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    const d = cur.exists ? cur.data() : { count: 0, lastAt: 0 };
    const now = Date.now();
    if (d.count >= MAX_ALERTS) return 0;
    if (d.count > 0 && now - d.lastAt < REMIND_EVERY_MS - 2000) return 0;
    tx.set(ref, { count: d.count + 1, lastAt: now });
    return d.count + 1;
  });
}

let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const now = Date.now();
    for (const [orderId, o] of waiting) {
      if (typeof o.createdAtMs === 'number' && now - o.createdAtMs > MAX_AGE_MS) {
        waiting.delete(orderId);
        continue;
      }
      if (!o.restaurantId) continue;
      const n = await claimNext(orderId).catch(e => {
        console.error('claim failed', e);
        return 0;
      });
      if (n > 0) await ring(orderId, o, n).catch(e => console.error('ring failed', e));
    }
  } finally {
    busy = false;
  }
}

db.collection('orders')
  .where('restaurantStatus', '==', 'new')
  .onSnapshot(
    snap => {
      const ids = new Set();
      snap.docs.forEach(d => {
        ids.add(d.id);
        waiting.set(d.id, d.data());
      });
      for (const id of [...waiting.keys()]) if (!ids.has(id)) waiting.delete(id); // accepted / rejected / cancelled: stop ringing
      tick().catch(console.error);
    },
    err => console.error('Listener error:', err)
  );
setInterval(() => tick().catch(console.error), 10_000);
console.log(`Foodio order alert worker running. Ring every ${REMIND_EVERY_MS / 1000}s, up to ${MAX_ALERTS} times per order.`);
