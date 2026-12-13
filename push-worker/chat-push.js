/**
 * Foodio chat push.
 *
 * When someone writes in an order chat and the other person's app is closed, this sends a push to their phone:
 *   customer -> rider        (thread `orders/{id}/messages`)
 *   rider -> customer
 *   customer -> restaurant   (thread `orders/{id}/restaurantChat`)
 *   restaurant -> customer
 * The phone is found through `fcmTokens` (customer: uid, restaurant / rider: ownerId). Tapping the push opens the right chat screen.
 * Each new message replaces the previous push of the same thread (same tag), so a long chat does not fill the notification shade.
 *
 * Run next to worker.js (same serviceAccountKey.json):   node chat-push.js
 *   pm2 start chat-push.js --name foodio-chat && pm2 save
 *
 * FIRST RUN: Firestore needs one "collection group" index for each thread (it is free). The worker prints an error with a link:
 * open the link while signed in to Firebase, press "Create index", wait 1-2 minutes, then restart the worker. Do it for both links.
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const messaging = getMessaging();

const STARTED = Date.now();
const DEAD_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);
const done = new Set(); // message ids already pushed (a listener can replay)

async function tokensFor(app, field, value) {
  if (!value) return [];
  const snap = await db.collection('fcmTokens').where('app', '==', app).where(field, '==', String(value)).get();
  return snap.docs.map(d => d.id);
}

async function push(doc, thread) {
  if (done.has(doc.ref.path)) return;
  done.add(doc.ref.path);
  const m = doc.data();
  if (!m.createdAt || m.createdAt < STARTED - 5000) return; // old history
  const orderRef = doc.ref.parent.parent;
  const order = (await orderRef.get()).data();
  if (!order) return;
  const orderId = orderRef.id;

  // who is the OTHER person?
  let tokens = [];
  let link = '';
  if (thread === 'rider') {
    if (m.senderRole === 'customer') {
      tokens = await tokensFor('rider', 'ownerId', order.riderId);
      link = '/rider/active-delivery';
    } else if (m.senderRole === 'rider') {
      tokens = await tokensFor('customer', 'uid', order.customerId);
      link = `/account/orders/${orderId}/track`;
    }
  } else {
    if (m.senderRole === 'customer') {
      tokens = await tokensFor('restaurant', 'ownerId', order.restaurantId);
      link = `/partner/orders/${orderId}`;
    } else if (m.senderRole === 'restaurant') {
      tokens = await tokensFor('customer', 'uid', order.customerId);
      link = `/account/orders/${orderId}/track`;
    }
  }
  if (tokens.length === 0) return;

  const res = await messaging.sendEachForMulticast({
    tokens,
    notification: { title: `💬 ${m.senderName || 'New message'}`, body: String(m.text || '').slice(0, 140) },
    data: { type: 'chat', link, broadcastId: `chat-${doc.ref.path}` },
    android: {
      priority: 'high',
      notification: { channelId: 'foodio_default', sound: 'default', tag: `chat-${orderId}-${thread}` },
    },
  });
  await Promise.all(
    res.responses.map((r, i) =>
      !r.success && DEAD_TOKEN_ERRORS.has(r.error?.code) ? db.collection('fcmTokens').doc(tokens[i]).delete().catch(() => {}) : null
    )
  );
  console.log(`[${new Date().toISOString()}] ${thread} chat ${orderId}: ${m.senderRole} -> ${res.successCount} ok, ${res.failureCount} failed`);
}

function watch(group, thread) {
  db.collectionGroup(group)
    .where('createdAt', '>', STARTED - 5000)
    .onSnapshot(
      snap => {
        snap.docChanges().forEach(c => {
          if (c.type === 'added') push(c.doc, thread).catch(e => console.error('chat push failed', e));
        });
      },
      err => console.error(`${group} listener error (see the index link in this message):`, err)
    );
}

watch('messages', 'rider');
watch('restaurantChat', 'restaurant');
console.log('Foodio chat push running.');
