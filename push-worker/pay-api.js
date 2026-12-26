/**
 * Foodio online payment server (EPS gateway).
 *
 * The customer's browser NEVER decides that an order is paid. The flow is:
 *   1. POST /api/pay/start   (signed-in customer with a verified mobile number) -> the server re-checks prices and money,
 *      keeps the order draft in Firestore `paymentIntents/{txn}`, asks EPS for a payment page and returns its link.
 *   2. The customer pays on the EPS page, EPS sends him back to /api/pay/return/<success|fail|cancel>/<txn>.
 *   3. The server asks EPS directly "is this transaction paid, and for how much?" (the address he came back to is
 *      never trusted). Only a verified payment of the exact amount creates the order (paymentStatus "Paid").
 *   4. A background sweeper repeats step 3 for payments whose customer closed the tab, and frees the coupon of
 *      payments that never completed.
 *   GET /api/pay/config   -> { enabled }     (checkout shows "Online payment" only when true)
 *   GET /api/pay/status?txn=...  (owner only)  -> { status, order }
 *   GET /api/pay/health
 *
 * Settings: eps.env beside this file (chmod 600), one KEY=value per line:
 *   EPS_BASE (https://sandboxpgapi.eps.com.bd  or  https://pgapi.eps.com.bd), EPS_USERNAME, EPS_PASSWORD,
 *   EPS_HASH_KEY, EPS_MERCHANT_ID, EPS_STORE_ID, and  PAY_ENABLED=1  (leave it out / 0 to keep online payment hidden).
 *   Optional: PUBLIC_URL (default https://usefoodio.com), PAY_PORT (3101).
 *
 * Run:   pm2 start pay-api.js --name foodio-pay && pm2 save
 * Test:  node pay-api.js --test            (gets a token and starts a 10 BDT payment, prints the payment page link)
 *        node pay-api.js --verify <txn>    (asks EPS about that payment)
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

/* ------------------------------------------------------------------ settings */
const here = (f) => new URL(f, import.meta.url);
const env = { ...process.env };
if (existsSync(here('./eps.env'))) {
  for (const line of readFileSync(here('./eps.env'), 'utf8').split(/\r?\n/)) {
    const i = line.indexOf('=');
    if (i > 0 && !line.trim().startsWith('#')) env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
}
const NEED = ['EPS_BASE', 'EPS_USERNAME', 'EPS_PASSWORD', 'EPS_HASH_KEY', 'EPS_MERCHANT_ID', 'EPS_STORE_ID'];
const missing = NEED.filter((k) => !env[k]);
const CONFIGURED = missing.length === 0;
const ENABLED = CONFIGURED && env.PAY_ENABLED === '1';
const PUBLIC = (env.PUBLIC_URL || 'https://usefoodio.com').replace(/\/$/, '');
const PORT = Number(env.PAY_PORT || 3101);
const EPS_BASE = String(env.EPS_BASE || '').replace(/\/$/, '');
const TOL = 0.5;
const DEFAULT_DELIVERY_FEE = 20;

const keyPath = env.SERVICE_ACCOUNT || here('./serviceAccountKey.json');
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const auth = getAuth();

/* ------------------------------------------------------------------ EPS */
const xhash = (data) => crypto.createHmac('sha512', Buffer.from(env.EPS_HASH_KEY, 'utf8')).update(String(data), 'utf8').digest('base64');

let tokenCache = { token: '', until: 0 };
async function epsToken(force = false) {
  if (!force && tokenCache.token && Date.now() < tokenCache.until) return tokenCache.token;
  const r = await epsCall('/v1/Auth/GetToken', env.EPS_USERNAME, { body: { userName: env.EPS_USERNAME, password: env.EPS_PASSWORD } });
  if (!r.token) throw new Error('EPS token failed: ' + (r.errorMessage || 'no token'));
  tokenCache = { token: r.token, until: Date.now() + 4 * 60 * 1000 };
  return r.token;
}

async function epsCall(route, hashData, { body, token } = {}) {
  const headers = { 'x-hash': xhash(hashData), 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(EPS_BASE + route, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`EPS HTTP ${res.status}: ${text.slice(0, 160)}`);
  }
}

async function epsInitialize(p) {
  const token = await epsToken();
  return epsCall('/v1/EPSEngine/InitializeEPS', p.txn, {
    token,
    body: {
      merchantId: env.EPS_MERCHANT_ID,
      storeId: env.EPS_STORE_ID,
      CustomerOrderId: p.orderId,
      merchantTransactionId: p.txn,
      transactionTypeId: 1,
      financialEntityId: 0,
      transitionStatusId: 0,
      totalAmount: Number(p.total.toFixed(2)),
      ipAddress: p.ip || '127.0.0.1',
      version: '1',
      successUrl: `${PUBLIC}/api/pay/return/success/${p.txn}`,
      failUrl: `${PUBLIC}/api/pay/return/fail/${p.txn}`,
      cancelUrl: `${PUBLIC}/api/pay/return/cancel/${p.txn}`,
      customerName: p.name || 'Customer',
      customerEmail: p.email || 'customer@usefoodio.com',
      CustomerAddress: p.address || 'Bangladesh',
      CustomerCity: p.city || 'Dhaka',
      CustomerState: p.city || 'Dhaka',
      CustomerPostcode: '1000',
      CustomerCountry: 'BD',
      CustomerPhone: p.phone,
      ShipmentName: p.name || 'Customer',
      ShipmentAddress: p.address || 'Bangladesh',
      ShipmentCity: p.city || 'Dhaka',
      ShipmentState: p.city || 'Dhaka',
      ShipmentPostcode: '1000',
      ShipmentCountry: 'BD',
      ValueA: p.orderId,
      ShippingMethod: 'NO',
      NoOfItem: String(p.count || 1),
      ProductName: p.product || 'Foodio order',
      ProductProfile: 'general',
      ProductCategory: 'Food',
    },
  });
}

async function epsStatus(txn) {
  const token = await epsToken();
  return epsCall('/v1/EPSEngine/CheckMerchantTransactionStatus?merchantTransactionId=' + encodeURIComponent(txn), txn, { token });
}

/* ------------------------------------------------------------------ helpers */
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : Number(v) || 0);
const str = (v, max = 300) => String(v ?? '').slice(0, max);
const promoKey = (c) => String(c || '').trim().toUpperCase();
const newTxn = () => String(Date.now()) + String(crypto.randomInt(100, 999));

async function signedIn(req) {
  const m = /^Bearer (.+)$/.exec(String(req.headers.authorization || ''));
  if (!m) return null;
  try {
    return await auth.verifyIdToken(m[1]);
  } catch {
    return null;
  }
}

/** Same checks as the order guard, but BEFORE any money is taken. Returns a list of problems (empty = fine). */
function checkDraft(d, rest) {
  const problems = [];
  const menu = Array.isArray(rest.menu) ? rest.menu : [];
  const items = Array.isArray(d.items) ? d.items : [];
  if (items.length === 0 || items.length > 60) problems.push('bad item list');
  let expSub = 0;
  for (const ci of items) {
    const it = ci?.item || {};
    const qty = num(ci?.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      problems.push('bad quantity');
      continue;
    }
    const m = menu.find((x) => x.id === (it.baseItemId || it.id));
    if (!m) {
      problems.push('not on the menu: ' + str(it.name, 60));
      continue;
    }
    let price = num(m.price);
    if (it.variantLabel) {
      const v = (m.variants || []).find((x) => x.label === it.variantLabel);
      if (!v) {
        problems.push('size not on the menu');
        continue;
      }
      price = num(v.price);
    }
    if (Math.abs(num(it.price) - price) > 0.01) problems.push('price changed: ' + str(it.name, 60));
    expSub += price * qty;
  }
  const fee = typeof rest.deliveryFee === 'number' ? rest.deliveryFee : DEFAULT_DELIVERY_FEE;
  if (Math.abs(num(d.subtotal) - expSub) > TOL) problems.push('subtotal');
  if (Math.abs(num(d.deliveryFee) - fee) > TOL) problems.push('delivery fee');
  const disc = num(d.discount);
  if (disc < 0 || disc > num(d.subtotal) + num(d.deliveryFee)) problems.push('discount');
  if (Math.abs(num(d.total) - (num(d.subtotal) + num(d.deliveryFee) - disc)) > TOL) problems.push('total');
  if (!(num(d.total) >= 1)) problems.push('total too small');
  return problems;
}

async function releasePromo(intent) {
  const code = promoKey(intent.promoCode);
  if (!code || !(intent.discount > 0)) return;
  const usageRef = db.collection('promoUsage').doc(`${intent.uid}_${code}`);
  const statsRef = db.collection('promoStats').doc(code);
  await db.runTransaction(async (tx) => {
    const u = await tx.get(usageRef);
    if (!u.exists || u.data().orderRef !== intent.orderId) return; // not this order's reservation
    const s = await tx.get(statsRef);
    tx.delete(usageRef);
    if (s.exists) tx.set(statsRef, { count: Math.max(0, num(s.data().count) - 1), updatedAt: Date.now() });
  });
}

function publicOrder(o) {
  return {
    id: o.id, restaurantId: o.restaurantId, restaurantName: o.restaurantName, restaurantImage: o.restaurantImage || '',
    items: o.items, subtotal: o.subtotal, deliveryFee: o.deliveryFee, discount: o.discount || 0, total: o.total,
    paymentMethod: 'online', deliveryAddress: o.deliveryAddress,
  };
}

/* ------------------------------------------------------------------ settle: ask EPS, then create the order */
const settling = new Set();
async function settle(txn) {
  if (settling.has(txn)) return;
  settling.add(txn);
  try {
    const ref = db.collection('paymentIntents').doc(txn);
    const claimed = await db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      if (!s.exists || s.data().status !== 'pending') return null;
      tx.update(ref, { status: 'settling', settlingAt: Date.now() });
      return s.data();
    });
    if (!claimed) return;

    let r;
    try {
      r = await epsStatus(txn);
    } catch (e) {
      console.error('EPS status check failed:', e.message);
      await ref.update({ status: 'pending' });
      return;
    }
    const st = String(r.Status || '').toLowerCase();

    if (st === 'success') {
      if (Math.abs(num(r.TotalAmount) - claimed.total) > 0.01) {
        console.error(`AMOUNT MISMATCH txn ${txn}: EPS ${r.TotalAmount}, order ${claimed.total}. Check in the EPS panel.`);
        await ref.update({ status: 'review', epsAmount: str(r.TotalAmount, 20), epsTransactionId: str(r.EpsTransactionId, 60) });
        return;
      }
      await createOrder(claimed, r);
      await ref.update({ status: 'paid', paidAt: Date.now(), epsTransactionId: str(r.EpsTransactionId, 60), via: str(r.FinancialEntity, 40) });
      return;
    }
    // EPS says "Cancel" even for a payment the customer has not started yet, so "Cancel" / "Failed" is final ONLY when the
    // customer really came back through the fail or cancel address. Otherwise the payment stays open (and is closed after 2 hours).
    if (claimed.returnedAs === 'fail' || claimed.returnedAs === 'cancel') {
      await ref.update({ status: claimed.returnedAs === 'cancel' ? 'cancelled' : 'failed' });
      await releasePromo(claimed).catch((e) => console.error('promo release:', e.message));
      return;
    }
    await ref.update({ status: 'pending' }); // not paid (yet)
  } catch (e) {
    console.error('settle error', txn, e.message);
    await db.collection('paymentIntents').doc(txn).update({ status: 'pending' }).catch(() => {});
  } finally {
    settling.delete(txn);
  }
}

async function createOrder(it, eps) {
  const d = it.draft;
  const restSnap = await db.collection('restaurants').doc(d.restaurantId).get();
  const r = restSnap.exists ? restSnap.data() : {};
  const now = new Date();
  const orderRef = db.collection('orders').doc(it.orderId);
  const order = {
    restaurantArea: r.area || '', restaurantAddress: r.address || '', restaurantPhone: r.phone || '',
    ...(typeof r.lat === 'number' && typeof r.lng === 'number' ? { restaurantLat: r.lat, restaurantLng: r.lng } : {}),
    restaurantImage: d.restaurantImage || '',
    restaurantStatus: 'new',
    deliveryStatus: 'NONE',
    updatedAt: Date.now(),
    id: it.orderId,
    orderNumber: it.orderId,
    customerName: d.customerName, area: d.area, address: d.address, instructions: d.instructions || '',
    customerId: it.uid,
    ...(typeof d.customerLat === 'number' && typeof d.customerLng === 'number' ? { customerLat: d.customerLat, customerLng: d.customerLng } : {}),
    cityId: d.cityId || '',
    restaurantId: d.restaurantId, restaurantName: d.restaurantName,
    subtotal: d.subtotal, deliveryFee: d.deliveryFee, discount: d.discount || 0, promoCode: d.promoCode || '',
    total: d.total,
    paymentMethod: 'online',
    paymentStatus: 'Paid',
    paymentGateway: 'EPS',
    paymentTransactionId: it.txn,
    epsTransactionId: str(eps.EpsTransactionId, 60),
    paidAt: Date.now(),
    status: 'PENDING',
    createdAt: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' }),
    createdAtMs: Date.now(),
    items: d.items,
    // the customer's phone is NOT stored on the order (the restaurant can read it): it goes to orders/{id}/private/contact
    deliveryAddress: (() => { const { phone: _p, ...a } = d.deliveryAddress || {}; return a; })(),
  };
  const contactPhone = String(d.phone || (d.deliveryAddress && d.deliveryAddress.phone) || '');
  const batch = db.batch();
  batch.create(orderRef, order);
  if (contactPhone) batch.set(orderRef.collection('private').doc('contact'), { phone: contactPhone, customerId: it.uid, createdAt: Date.now() });
  await batch.commit().catch((e) => {
    if (e.code === 6 || /ALREADY_EXISTS/.test(String(e.message))) return; // already created by an earlier attempt
    throw e;
  });
}

/* ------------------------------------------------------------------ routes */
async function start(req, body, ip) {
  if (!ENABLED) return [503, { error: 'online_payment_off' }];
  const user = await signedIn(req);
  if (!user) return [401, { error: 'login_required' }];
  if (!user.phone) return [403, { error: 'phone_not_verified' }];
  const d = body.draft || {};
  const orderId = str(d.orderId, 30);
  if (!/^FD-[A-Z0-9]{4,16}$/.test(orderId)) return [400, { error: 'bad_order_id' }];
  if ((await db.collection('orders').doc(orderId).get()).exists) return [409, { error: 'order_exists' }];

  const restId = str(d.restaurantId, 120);
  const restSnap = restId ? await db.collection('restaurants').doc(restId).get() : null;
  if (!restSnap || !restSnap.exists) return [400, { error: 'restaurant_not_found' }];
  const rest = restSnap.data();

  // stop a customer starting a pile of unpaid payments
  const open = await db.collection('paymentIntents').where('uid', '==', user.uid).where('status', '==', 'pending').limit(6).get();
  if (open.size >= 5) return [429, { error: 'too_many_open_payments' }];

  const problems = checkDraft(d, rest);
  if (problems.length) return [409, { error: 'order_changed', problems: problems.slice(0, 5) }];

  const code = promoKey(d.promoCode);
  if (num(d.discount) > 0) {
    const u = code ? await db.collection('promoUsage').doc(`${user.uid}_${code}`).get() : null;
    if (!u || !u.exists || u.data().orderRef !== orderId) return [409, { error: 'coupon_not_reserved' }];
  }

  const phone = str(d.phone, 20).replace(/\D/g, '');
  const draft = {
    restaurantId: restId, restaurantName: str(rest.name || d.restaurantName, 120), restaurantImage: str(d.restaurantImage, 500),
    customerName: str(d.customerName, 80), phone, address: str(d.address, 300), area: str(d.area, 120),
    instructions: str(d.instructions, 300), cityId: str(d.cityId, 60),
    ...(typeof d.customerLat === 'number' && typeof d.customerLng === 'number' ? { customerLat: d.customerLat, customerLng: d.customerLng } : {}),
    items: d.items, subtotal: num(d.subtotal), deliveryFee: num(d.deliveryFee), discount: num(d.discount), promoCode: code, total: num(d.total),
    deliveryAddress: {
      customerName: str(d.customerName, 80), phone, address: str(d.address, 300), area: str(d.area, 120), instructions: str(d.instructions, 300),
    },
  };
  const txn = newTxn();
  await db.collection('paymentIntents').doc(txn).set({
    txn, uid: user.uid, orderId, total: draft.total, discount: draft.discount, promoCode: code,
    status: 'pending', createdAt: Date.now(), draft,
  });

  let r;
  try {
    r = await epsInitialize({
      txn, orderId, total: draft.total, ip, name: draft.customerName, email: user.email, phone, address: draft.address,
      city: draft.cityId || draft.area, count: draft.items.length, product: draft.restaurantName,
    });
  } catch (e) {
    console.error('EPS initialize failed:', e.message);
    await db.collection('paymentIntents').doc(txn).update({ status: 'failed' });
    return [502, { error: 'gateway_unreachable' }];
  }
  if (!r.RedirectURL) {
    console.error('EPS refused:', r.ErrorCode, r.ErrorMessage);
    await db.collection('paymentIntents').doc(txn).update({ status: 'failed' });
    return [502, { error: 'gateway_refused' }];
  }
  return [200, { ok: true, txn, redirectUrl: r.RedirectURL }];
}

async function status(req, query) {
  const user = await signedIn(req);
  if (!user) return [401, { error: 'login_required' }];
  const txn = str(query.get('txn'), 40).replace(/\D/g, '');
  const ref = db.collection('paymentIntents').doc(txn || '_none_');
  let snap = await ref.get();
  if (!snap.exists || snap.data().uid !== user.uid) return [404, { error: 'not_found' }];
  if (snap.data().status === 'pending') {
    await settle(txn);
    snap = await ref.get();
  }
  const it = snap.data();
  const paid = it.status === 'paid';
  return [200, {
    status: it.status, orderId: it.orderId, total: it.total,
    ...(paid ? { order: publicOrder({ ...it.draft, id: it.orderId }) } : {}),
  }];
}

/* ------------------------------------------------------------------ sweeper (customer closed the tab, no return visit) */
async function sweep() {
  try {
    const now = Date.now();
    const snaps = await db.collection('paymentIntents').where('status', 'in', ['pending', 'settling']).limit(100).get();
    for (const doc of snaps.docs) {
      const it = doc.data();
      if (it.status === 'settling') {
        if (now - (it.settlingAt || 0) > 2 * 60 * 1000 && !settling.has(it.txn)) await doc.ref.update({ status: 'pending' });
        continue;
      }
      const age = now - it.createdAt;
      if (age < 90 * 1000) continue; // give the customer time to pay
      await settle(it.txn);
      if (age > 120 * 60 * 1000) {
        const fresh = await doc.ref.get();
        if (fresh.data().status === 'pending') {
          await doc.ref.update({ status: 'expired' });
          await releasePromo(it).catch(() => {});
        }
      }
    }
  } catch (e) {
    console.error('sweep error:', e.message);
  }
}

/* ------------------------------------------------------------------ command line tests */
if (process.argv[2] === '--test' || process.argv[2] === '--verify') {
  (async () => {
    if (!CONFIGURED) throw new Error('Missing in eps.env: ' + missing.join(', '));
    await epsToken(true);
    console.log('Token OK');
    if (process.argv[2] === '--verify') {
      const r = await epsStatus(process.argv[3]);
      console.log({ Status: r.Status, TotalAmount: r.TotalAmount, FinancialEntity: r.FinancialEntity, ErrorMessage: r.ErrorMessage });
      return;
    }
    const txn = newTxn();
    const r = await epsInitialize({ txn, orderId: 'TEST-' + txn, total: 10, name: 'Test Customer', phone: '01700000000', address: 'Dhaka', city: 'Dhaka', count: 1, product: 'Test' });
    if (!r.RedirectURL) throw new Error('Initialize failed: ' + (r.ErrorMessage || JSON.stringify(r)));
    console.log('Payment page:', r.RedirectURL);
    console.log('Transaction ID:', txn);
  })().then(() => process.exit(0), (e) => { console.error('FAILED:', e.message); process.exit(1); });
} else {
  /* ---------------------------------------------------------------- http */
  const ORIGINS = new Set([PUBLIC, 'https://www.usefoodio.com', 'capacitor://localhost', 'https://localhost', 'http://localhost']);
  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin || '';
    if (ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    const reply = (code, obj) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(obj));
    };
    const url = new URL(req.url || '/', 'http://x');
    const path = url.pathname;
    const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '127.0.0.1';
    try {
      if (req.method === 'OPTIONS') return reply(204, {});
      if (req.method === 'GET' && path === '/api/pay/health') return reply(200, { ok: true });
      if (req.method === 'GET' && path === '/api/pay/config') return reply(200, { enabled: ENABLED });

      const ret = /^\/api\/pay\/return\/(success|fail|cancel)\/(\d{10,30})$/.exec(path);
      if (req.method === 'GET' && ret) {
        if (ENABLED) {
          // remember which address he came back through, then ask EPS directly (the word in the address never proves a payment)
          await db.collection('paymentIntents').doc(ret[2]).update({ returnedAs: ret[1] }).catch(() => {});
          await settle(ret[2]);
        }
        res.writeHead(302, { Location: `${PUBLIC}/payment/result?txn=${ret[2]}`, 'Cache-Control': 'no-store' });
        return res.end();
      }
      if (req.method === 'GET' && path === '/api/pay/status') {
        const [c, o] = await status(req, url.searchParams);
        return reply(c, o);
      }
      if (req.method === 'POST' && path === '/api/pay/start') {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 60000) return reply(413, { error: 'too_large' });
        }
        let body = {};
        try { body = JSON.parse(raw || '{}'); } catch { return reply(400, { error: 'bad_json' }); }
        const [c, o] = await start(req, body, ip);
        return reply(c, o);
      }
      return reply(404, { error: 'not_found' });
    } catch (e) {
      console.error('request error', path, e.message);
      return reply(500, { error: 'server_error' });
    }
  });
  server.listen(PORT, '127.0.0.1', () => console.log(`Foodio pay server on 127.0.0.1:${PORT} (${ENABLED ? 'ONLINE PAYMENT ON' : CONFIGURED ? 'configured, PAY_ENABLED not 1: hidden' : 'eps.env incomplete: hidden'})`));
  if (ENABLED) setInterval(sweep, 60 * 1000);
}
