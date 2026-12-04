/**
 * Foodio order guard (price check).
 * The customer app works out the order total itself, so this worker re-checks every NEW order against the real data:
 *   - each dish / size price against the restaurant's menu (restaurants/{id}.menu)
 *   - the delivery fee against the restaurant's fee
 *   - the discount against the promo code (offers/{CODE}, dashRewards/{CODE} or the built-in codes)
 *   - quantities, payment method (Cash on Delivery only for now) and the total
 * It writes the result on the order:  priceCheck = "ok" | "mismatch"  (+ priceCheckNote, priceCheckAt).
 * A "mismatch" shows as a red alert in the admin panel. It does NOT cancel the order unless you start it with
 * AUTO_CANCEL_ON_MISMATCH=true (off by default: a restaurant that changed a price a minute ago would also show as mismatch).
 *
 * Run next to push-worker/worker.js (same serviceAccountKey.json):   node order-guard.js
 *   pm2 start order-guard.js --name foodio-guard && pm2 save
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();

const AUTO_CANCEL = String(process.env.AUTO_CANCEL_ON_MISMATCH || 'false').toLowerCase() === 'true';
const TOL = 1; // taka rounding allowed
const DEFAULT_DELIVERY_FEE = 20; // same default the customer app uses when a restaurant has no fee

// Same built-in codes as src/services/promos.ts (an offers/{CODE} document with the same code overrides them).
const BUILTIN_PROMOS = {
  WELCOME20: { discountType: 'Percentage', discountAmount: 20, minOrder: 0, maxDiscount: 100 },
  FREEDEL: { discountType: 'Free Delivery', discountAmount: 0, minOrder: 0 },
  STUDENT15: { discountType: 'Percentage', discountAmount: 15, minOrder: 200, maxDiscount: 70 },
  FEAST100: { discountType: 'Fixed Amount', discountAmount: 100, minOrder: 500 },
};

const promoKey = raw => String(raw || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');

// Same formula as promoDiscount() in src/services/promos.ts
function promoDiscount(p, subtotal, deliveryFee) {
  if (p.discountType === 'Free Delivery') return Math.max(0, deliveryFee);
  if (p.discountType === 'Percentage') {
    const raw = Math.round((subtotal * p.discountAmount) / 100);
    return Math.max(0, p.maxDiscount ? Math.min(p.maxDiscount, raw) : raw);
  }
  return Math.max(0, Math.min(p.discountAmount, subtotal));
}

async function findPromo(code, uid) {
  const offer = await db.collection('offers').doc(code).get();
  if (offer.exists) return offer.data();
  if (code.startsWith('DASH-')) {
    const r = await db.collection('dashRewards').doc(code).get();
    if (r.exists && r.data().uid === uid) {
      const d = r.data();
      return {
        discountType: d.discountType,
        discountAmount: d.discountAmount,
        minOrder: d.minOrder || 0,
        maxDiscount: d.maxDiscount > 0 ? d.maxDiscount : undefined,
      };
    }
    return null;
  }
  return BUILTIN_PROMOS[code] || null;
}

async function checkOrder(o) {
  const problems = [];
  const num = v => Number(v);

  const restSnap = await db.collection('restaurants').doc(String(o.restaurantId || '_none_')).get();
  if (!restSnap.exists) return ['restaurant not found: ' + o.restaurantId];
  const rest = restSnap.data();
  const menu = Array.isArray(rest.menu) ? rest.menu : [];

  const items = Array.isArray(o.items) ? o.items : [];
  if (items.length === 0) problems.push('order has no items');

  let expSub = 0;
  for (const ci of items) {
    const it = ci.item || {};
    const label = it.name || it.id || 'item';
    const qty = num(ci.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      problems.push('bad quantity for ' + label);
      continue;
    }
    const m = menu.find(x => x.id === (it.baseItemId || it.id));
    if (!m) {
      problems.push('not on the menu: ' + label);
      continue;
    }
    let price = num(m.price);
    if (it.variantLabel) {
      const v = (m.variants || []).find(x => x.label === it.variantLabel);
      if (!v) {
        problems.push('size not on the menu: ' + label);
        continue;
      }
      price = num(v.price);
    }
    if (Math.abs(num(it.price) - price) > 0.01) problems.push(`${label}: order ৳${it.price}, menu ৳${price}`);
    expSub += price * qty;
  }

  const expFee = typeof rest.deliveryFee === 'number' ? rest.deliveryFee : DEFAULT_DELIVERY_FEE;
  if (Math.abs(num(o.subtotal) - expSub) > TOL) problems.push(`subtotal ৳${o.subtotal}, menu says ৳${expSub}`);
  if (Math.abs(num(o.deliveryFee) - expFee) > TOL) problems.push(`delivery fee ৳${o.deliveryFee}, restaurant fee ৳${expFee}`);

  const disc = num(o.discount) || 0;
  if (disc > 0) {
    const code = promoKey(o.promoCode);
    const promo = code ? await findPromo(code, o.customerId) : null;
    if (!promo) {
      problems.push(`discount ৳${disc} without a valid promo code (${o.promoCode || 'none'})`);
    } else {
      if (expSub < (promo.minOrder || 0)) problems.push(`code ${code} needs a minimum of ৳${promo.minOrder}`);
      if (promo.restaurantId && promo.restaurantId !== o.restaurantId) problems.push(`code ${code} is for another restaurant`);
      const allowed = promoDiscount(promo, expSub, expFee);
      if (disc > allowed + TOL) problems.push(`discount ৳${disc}, code ${code} allows ৳${allowed}`);
    }
  }

  const expTotal = Math.max(0, expSub + expFee - disc);
  if (Math.abs(num(o.total) - expTotal) > TOL) problems.push(`total ৳${o.total}, expected ৳${expTotal}`);
  if (o.paymentMethod && o.paymentMethod !== 'cod') problems.push('payment method is ' + o.paymentMethod + ' (only cod is allowed now)');

  return problems;
}

const inFlight = new Set();

async function handle(docSnap) {
  const id = docSnap.id;
  const o = docSnap.data();
  if (o.priceCheck || inFlight.has(id)) return; // already checked
  inFlight.add(id);
  try {
    const problems = await checkOrder(o);
    const ok = problems.length === 0;
    const patch = {
      priceCheck: ok ? 'ok' : 'mismatch',
      priceCheckAt: Date.now(),
      priceCheckNote: ok ? '' : problems.join('; ').slice(0, 500),
    };
    if (!ok && AUTO_CANCEL) {
      Object.assign(patch, {
        status: 'CANCELLED',
        restaurantStatus: 'cancelled',
        deliveryStatus: 'NONE',
        cancelReason: 'Price check failed',
        updatedAt: Date.now(),
      });
    }
    await docSnap.ref.update(patch);
    if (!ok && AUTO_CANCEL) {
      await db.collection('dispatch').doc(id).update({ open: false, updatedAt: Date.now() }).catch(() => {});
    }
    console.log(`[${new Date().toISOString()}] ${id}: ${patch.priceCheck}${ok ? '' : ' - ' + patch.priceCheckNote}${!ok && AUTO_CANCEL ? ' (cancelled)' : ''}`);
  } catch (e) {
    console.error('Check failed for ' + id + ' (will retry):', e?.message || e);
  } finally {
    inFlight.delete(id);
  }
}

async function scan() {
  const snap = await db.collection('orders').where('restaurantStatus', '==', 'new').get();
  for (const d of snap.docs) await handle(d);
}

// New orders are checked instantly; the timer retries any that failed (e.g. a network hiccup).
db.collection('orders').where('restaurantStatus', '==', 'new').onSnapshot(
  snap => snap.docChanges().forEach(ch => ch.type !== 'removed' && handle(ch.doc)),
  err => console.error('Listener error:', err)
);
setInterval(() => scan().catch(console.error), 60_000);
console.log(`Foodio order guard running (auto-cancel on mismatch: ${AUTO_CANCEL ? 'ON' : 'off'}).`);
