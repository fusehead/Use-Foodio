/**
 * One-time migration: move the customer's phone number off OLD orders into the private document.
 *
 *   orders/{id}.phone, orders/{id}.deliveryAddress.phone   ->   orders/{id}/private/contact { phone, customerId, createdAt }
 *
 * New orders already do this. Old orders still have the number on the order itself, which the restaurant's account can read,
 * so run this once after deploying the new firestore.rules and the new website / apps.
 *
 *   node migrate-order-phones.js          -> DRY RUN: only counts, changes nothing
 *   node migrate-order-phones.js --run    -> does it
 *
 * Safe to run again: orders that no longer have a number are skipped, and an existing private contact is never overwritten.
 * Same serviceAccountKey.json as the other workers.
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const RUN = process.argv.includes('--run');

const snap = await db.collection('orders').get();
let todo = 0;
let moved = 0;
let kept = 0;
let batch = db.batch();
let inBatch = 0;

for (const docSnap of snap.docs) {
  const d = docSnap.data();
  const addr = d.deliveryAddress && typeof d.deliveryAddress === 'object' ? d.deliveryAddress : {};
  const phone = String(d.phone || addr.phone || '');
  const hasTop = Object.prototype.hasOwnProperty.call(d, 'phone');
  const hasAddr = Object.prototype.hasOwnProperty.call(addr, 'phone');
  if (!hasTop && !hasAddr) continue;
  todo++;
  if (!RUN) continue;

  const contactRef = docSnap.ref.collection('private').doc('contact');
  if (phone && !(await contactRef.get()).exists) {
    batch.set(contactRef, { phone, customerId: d.customerId || '', createdAt: Date.now() });
    inBatch++;
    moved++;
  } else if (phone) {
    kept++; // a private contact already exists: keep it
  }
  const patch = {};
  if (hasTop) patch.phone = FieldValue.delete();
  if (hasAddr) patch['deliveryAddress.phone'] = FieldValue.delete();
  batch.update(docSnap.ref, patch);
  inBatch++;
  if (inBatch >= 400) {
    await batch.commit();
    batch = db.batch();
    inBatch = 0;
  }
}
if (RUN && inBatch > 0) await batch.commit();

console.log(`Orders checked: ${snap.size}`);
console.log(`Orders that still have a phone on them: ${todo}`);
if (RUN) console.log(`Moved to private contact: ${moved}  (already had one: ${kept}). The phone was removed from the orders.`);
else console.log('Dry run only. Run with --run to move them.');
process.exit(0);
