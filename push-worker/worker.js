/**
 * Foodio push worker.
 * Watches Firestore `pushBroadcasts` (queued by Admin -> Notifications) and sends each message to the
 * customer / restaurant / rider phones through Firebase Cloud Messaging. Phones are found in `fcmTokens`.
 *
 * Run on your VPS (or your own PC while testing):   npm install && node worker.js
 * Needs ./serviceAccountKey.json  (Firebase Console -> Project settings -> Service accounts -> Generate new private key)
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const messaging = getMessaging();

const CHANNEL_ID = 'foodio_default'; // same id the apps create
const DEAD_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

// Which phones? app = customer | restaurant | rider; audience = all phones of that app, or one account.
async function tokensFor(b) {
  const app = b.app || 'customer';
  let q = db.collection('fcmTokens').where('app', '==', app);
  const target = b.targetId || b.uid; // b.uid = older customer-only messages
  if (b.audience === 'one' || b.audience === 'user') {
    q = q.where(app === 'customer' ? 'uid' : 'ownerId', '==', target || '__none__');
  }
  const snap = await q.get();
  return snap.docs.map(d => d.id);
}

async function sendBroadcast(ref, b) {
  // Claim it first, so two workers (or a restart) never send the same message twice.
  const claimed = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    if (!cur.exists || cur.data().status !== 'pending') return false;
    tx.update(ref, { status: 'sending' });
    return true;
  });
  if (!claimed) return;

  try {
    const tokens = await tokensFor(b);
    let sent = 0, failed = 0;
    for (let i = 0; i < tokens.length; i += 500) {
      const chunk = tokens.slice(i, i + 500);
      const res = await messaging.sendEachForMulticast({
        tokens: chunk,
        notification: { title: b.title, body: b.message },
        data: {
          broadcastId: ref.id,
          type: String(b.type || 'announcement'),
          ...(b.link ? { link: String(b.link) } : {}),
        },
        android: { priority: 'high', notification: { channelId: CHANNEL_ID, sound: 'default' } },
      });
      sent += res.successCount;
      failed += res.failureCount;
      // forget phones that uninstalled the app / token expired
      await Promise.all(
        res.responses.map((r, idx) =>
          !r.success && DEAD_TOKEN_ERRORS.has(r.error?.code)
            ? db.collection('fcmTokens').doc(chunk[idx]).delete().catch(() => {})
            : null
        )
      );
    }
    await ref.update({ status: 'sent', sentCount: sent, failedCount: failed, devices: tokens.length, sentAt: Date.now() });
    console.log(`[${new Date().toISOString()}] ${ref.id} "${b.title}" -> ${sent} sent, ${failed} failed (${tokens.length} devices)`);
  } catch (e) {
    console.error('Send failed:', e);
    await ref.update({ status: 'failed', error: String(e?.message || e) }).catch(() => {});
  }
}

async function processDue() {
  const snap = await db.collection('pushBroadcasts').where('status', '==', 'pending').get();
  const now = Date.now();
  for (const d of snap.docs) {
    const b = d.data();
    if ((b.sendAt || 0) <= now) await sendBroadcast(d.ref, b);
  }
}

// New messages are picked up instantly; the timer also handles scheduled ones when their time comes.
db.collection('pushBroadcasts').where('status', '==', 'pending').onSnapshot(
  () => processDue().catch(console.error),
  err => console.error('Listener error:', err)
);
setInterval(() => processDue().catch(console.error), 30_000);
console.log('Foodio push worker running. Waiting for notifications from the admin portal...');
