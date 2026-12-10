/**
 * Foodio dispatch alert worker (rider APK).
 *
 * The chime inside the rider app only rings while the app is open. This worker pushes every open delivery request
 * (collection `dispatch`, open == true) to the riders who are ALLOWED to see it, on the loud "foodio_dispatch" channel
 * (high priority, rising chime), and rings again a few times until somebody takes the order.
 *
 * Who gets it = the same rule as the app (src/services/dispatch.ts):
 *   - rider is online (heartbeat in the last 3 minutes), account Active, and NOT already on a delivery
 *   - rider's GPS (sent in the last 5 minutes) is within the current radius of the restaurant pin:
 *       2 km at first, 4 km after 2 min, 6 km after 4 min, every online rider after 6 min
 *   - if the restaurant has no map pin yet, every free online rider gets it
 * Each rider is rung at most MAX_RINGS times per order (first ring + reminders every REMIND_EVERY_SEC), so nobody is nagged forever.
 * As soon as a rider takes the order the job card closes and the ringing stops for everybody.
 *
 * Run next to worker.js (same serviceAccountKey.json):   node dispatch-alert.js
 *   pm2 start dispatch-alert.js --name foodio-dispatch && pm2 save
 *
 * Optional environment variables: REMIND_EVERY_SEC (30), MAX_RINGS (3), MAX_AGE_MIN (30)
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const messaging = getMessaging();

const CHANNEL_ID = 'foodio_dispatch'; // created by the rider app (services/pushNotifications.ts)
const SOUND = 'new_request'; // android-res/notif-res/raw/new_request.wav
const REMIND_EVERY_MS = Number(process.env.REMIND_EVERY_SEC || 30) * 1000;
const MAX_RINGS = Number(process.env.MAX_RINGS || 3);
const MAX_AGE_MS = Number(process.env.MAX_AGE_MIN || 30) * 60_000;
const ONLINE_WINDOW_MS = 3 * 60_000;
const GPS_WINDOW_MS = 5 * 60_000;
// same steps as DISPATCH_WIDENING in src/services/dispatch.ts (km = null -> every rider)
const WIDENING = [
  { afterSec: 0, km: 2 },
  { afterSec: 120, km: 4 },
  { afterSec: 240, km: 6 },
  { afterSec: 360, km: null },
];
const BUSY_STATUSES = ['ACCEPTED', 'HEADING_TO_PICKUP', 'ARRIVED_AT_RESTAURANT', 'PICKED_UP', 'HEADING_TO_CUSTOMER', 'ARRIVED_AT_CUSTOMER'];
const DEAD_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

const waiting = new Map(); // orderId -> dispatch job card
const onlineRiders = new Map(); // uid -> rider doc data
const busyRiderIds = new Set(); // riderId of riders who are on a delivery right now

function haversineKm(a, b) {
  const R = 6371;
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function radiusNow(job, now) {
  const since = typeof job.requestedAt === 'number' ? job.requestedAt : job.updatedAt || now;
  const waited = Math.max(0, (now - since) / 1000);
  let km = WIDENING[0].km;
  for (const step of WIDENING) if (waited >= step.afterSec) km = step.km;
  return km;
}

function eligible(job, rider, now) {
  if (rider.status === 'Suspended' || !rider.riderId || busyRiderIds.has(rider.riderId)) return false;
  if (!rider.online || now - (rider.lastSeen || 0) > ONLINE_WINDOW_MS) return false;
  const hasPin = typeof job.restaurantLat === 'number' && typeof job.restaurantLng === 'number';
  const radius = radiusNow(job, now);
  if (!hasPin || radius === null) return true; // no pin / waited long: every free online rider
  if (typeof rider.lat !== 'number' || typeof rider.lng !== 'number' || now - (rider.locAt || 0) > GPS_WINDOW_MS) return false;
  return haversineKm({ lat: rider.lat, lng: rider.lng }, { lat: job.restaurantLat, lng: job.restaurantLng }) <= radius;
}

async function claimRing(orderId, riderId) {
  const ref = db.collection('dispatchAlerts').doc(`${orderId}_${riderId}`);
  return db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    const d = cur.exists ? cur.data() : { count: 0, lastAt: 0 };
    const now = Date.now();
    if (d.count >= MAX_RINGS) return 0;
    if (d.count > 0 && now - d.lastAt < REMIND_EVERY_MS - 2000) return 0;
    tx.set(ref, { count: d.count + 1, lastAt: now, orderId, riderId });
    return d.count + 1;
  });
}

async function ring(orderId, job, riderId, n) {
  const snap = await db.collection('fcmTokens').where('app', '==', 'rider').where('ownerId', '==', riderId).get();
  const tokens = snap.docs.map(d => d.id);
  if (tokens.length === 0) return;
  const earn = Math.round(Number(job.riderPay) || 0);
  const res = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: n === 1 ? '🛵 New delivery request' : '⏰ Delivery request still waiting',
      body: `Pickup: ${job.restaurantName || 'Restaurant'}${job.restaurantArea ? ` (${job.restaurantArea})` : ''}${earn ? ` • Earn ৳${earn}` : ''}`,
    },
    data: { type: 'dispatch', link: '/rider/deliveries', broadcastId: `dispatch-${orderId}-${n}` },
    android: {
      priority: 'high',
      ttl: 60_000,
      notification: {
        channelId: CHANNEL_ID,
        sound: SOUND,
        tag: `dispatch-${orderId}`,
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
  console.log(`[${new Date().toISOString()}] order ${orderId} -> ${riderId} ring #${n}: ${res.successCount} ok, ${res.failureCount} failed`);
}

let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const now = Date.now();
    for (const [orderId, job] of waiting) {
      const since = typeof job.requestedAt === 'number' ? job.requestedAt : job.updatedAt || now;
      if (now - since > MAX_AGE_MS) {
        waiting.delete(orderId);
        continue;
      }
      for (const rider of onlineRiders.values()) {
        if (!eligible(job, rider, now)) continue;
        const n = await claimRing(orderId, rider.riderId).catch(e => {
          console.error('claim failed', e);
          return 0;
        });
        if (n > 0) await ring(orderId, job, rider.riderId, n).catch(e => console.error('ring failed', e));
      }
    }
  } finally {
    busy = false;
  }
}

db.collection('dispatch')
  .where('open', '==', true)
  .onSnapshot(
    snap => {
      const ids = new Set();
      snap.docs.forEach(d => {
        ids.add(d.id);
        waiting.set(d.id, d.data());
      });
      for (const id of [...waiting.keys()]) if (!ids.has(id)) waiting.delete(id); // taken / cancelled: stop ringing
      tick().catch(console.error);
    },
    err => console.error('dispatch listener error:', err)
  );

db.collection('riders')
  .where('online', '==', true)
  .onSnapshot(
    snap => {
      onlineRiders.clear();
      snap.docs.forEach(d => onlineRiders.set(d.id, d.data()));
    },
    err => console.error('riders listener error:', err)
  );

db.collection('orders')
  .where('deliveryStatus', 'in', BUSY_STATUSES)
  .onSnapshot(
    snap => {
      busyRiderIds.clear();
      snap.docs.forEach(d => {
        const r = d.data().riderId;
        if (r) busyRiderIds.add(String(r));
      });
    },
    err => console.error('busy riders listener error:', err)
  );

setInterval(() => tick().catch(console.error), 10_000);
console.log(`Foodio dispatch alert worker running. Up to ${MAX_RINGS} rings per rider per order, every ${REMIND_EVERY_MS / 1000}s.`);
