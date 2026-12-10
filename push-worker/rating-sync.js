/**
 * Foodio rating sync.
 * Works out every restaurant's REAL rating = the average of its customers' reviews (restaurantReviews, not Hidden)
 * and writes it to the public collection `restaurantRatings/{restaurantId}` = { rating, count, updatedAt }.
 * The customer app shows it ("4.6 (23)"), or "New" when a restaurant has no reviews yet.
 *
 * It reacts to every new review / reply / admin hide in a second, and does a full recount when it starts.
 * Run next to worker.js (same serviceAccountKey.json):   node rating-sync.js
 *   pm2 start rating-sync.js --name foodio-rating && pm2 save
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();

async function recount(restaurantId) {
  const snap = await db.collection('restaurantReviews').where('restaurantId', '==', restaurantId).get();
  const ratings = snap.docs.map(d => d.data()).filter(r => r.status !== 'Hidden').map(r => Number(r.rating)).filter(n => n >= 1 && n <= 5);
  const ref = db.collection('restaurantRatings').doc(restaurantId);
  if (ratings.length === 0) {
    await ref.delete().catch(() => {});
    return;
  }
  const avg = Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;
  await ref.set({ rating: avg, count: ratings.length, updatedAt: Date.now() });
  console.log(`[${new Date().toISOString()}] ${restaurantId}: ${avg} (${ratings.length} reviews)`);
}

let first = true;
const queue = new Set();
let running = false;
async function drain() {
  if (running) return;
  running = true;
  try {
    while (queue.size > 0) {
      const id = queue.values().next().value;
      queue.delete(id);
      await recount(id).catch(e => console.error('recount failed for', id, e));
    }
  } finally {
    running = false;
  }
}

db.collection('restaurantReviews').onSnapshot(
  snap => {
    // first snapshot = every review: recount every restaurant that has one. Later: only the restaurants that changed.
    const docs = first ? snap.docs : snap.docChanges().map(c => c.doc);
    first = false;
    docs.forEach(d => {
      const id = d.data().restaurantId;
      if (id) queue.add(String(id));
    });
    drain().catch(console.error);
  },
  err => console.error('reviews listener error:', err)
);
console.log('Foodio rating sync running.');
