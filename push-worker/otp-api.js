/**
 * Foodio mobile-number login (OTP) server.
 *
 * ONE ACCOUNT PER MOBILE NUMBER. A customer proves the number with a 6-digit SMS code; the server then logs him into the
 * account that belongs to that number (or creates it the first time). A number can never have two accounts:
 *   - the number is locked to its account in Firestore `phones/{01XXXXXXXXX}` and on the Firebase Auth user itself (phoneNumber is unique there),
 *   - the app login token carries the verified number (custom claim `phone`), and the database rules only let accounts with a
 *     verified number place orders.
 *
 *   POST /api/otp/send      { phone }                 -> SMS with the code
 *   POST /api/otp/verify    { phone, code }           -> { token }                (existing account)
 *                                                      -> { needName, ticket }    (new number: ask his name)
 *   POST /api/otp/complete  { ticket, name }          -> { token }                (creates the account)
 *   Google (or other) accounts that have no verified number yet, signed in (Authorization: Bearer <Firebase ID token>):
 *   POST /api/otp/send-link { phone }                 -> SMS with the code (409 if the number belongs to another account)
 *   POST /api/otp/link      { phone, code }           -> the number is now verified and locked to THIS account
 *   GET  /api/otp/health
 *
 * SMS gateway = Preveia Air. Admin -> Integrations -> SMS: provider "Preveia Air", paste the API key (pva_...), switch it ACTIVE
 *   (stored in Firestore adminConfig/sms). Optional env PREVEIA_BASE_URL (default https://air.preveia.com).
 *
 * Run (same folder / same serviceAccountKey.json as the other workers):
 *   node otp-api.js                         (listens on 127.0.0.1:3100, nginx forwards /api/otp/ to it)
 *   pm2 start otp-api.js --name foodio-otp && pm2 save
 * Test your gateway without the app:
 *   node otp-api.js --test 01XXXXXXXXX
 *
 * Optional environment variables: OTP_PORT (3100), OTP_DAILY_CAP (3000 SMS / day, protects your SMS bill),
 *   OTP_ALLOWED_ORIGINS (extra comma-separated origins), OTP_SECRET (a long random text; default = derived from the service account key).
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();
const auth = getAuth();

const PORT = Number(process.env.OTP_PORT || 3100);
const SECRET = process.env.OTP_SECRET || crypto.createHash('sha256').update(String(serviceAccount.private_key)).digest('hex');
const CODE_TTL_MS = 5 * 60_000;
const RESEND_MS = 60_000;
const MAX_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;
const DAILY_CAP = Number(process.env.OTP_DAILY_CAP || 3000);
const TICKET_TTL_MS = 10 * 60_000;
const ORIGINS = new Set(
  [
    'https://usefoodio.com',
    'https://www.usefoodio.com',
    'https://localhost', // Android app (Capacitor, androidScheme https)
    'capacitor://localhost',
    'http://localhost',
    'http://localhost:5173',
    ...String(process.env.OTP_ALLOWED_ORIGINS || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
  ]
);

/* ------------------------------------------------------------------ helpers */
const hmac = text => crypto.createHmac('sha256', SECRET).update(text).digest('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
/** 01712345678 / +8801712345678 / 8801712-345678 -> 01712345678, or '' */
function normalizePhone(input) {
  let d = String(input || '').replace(/[^0-9]/g, '');
  if (d.startsWith('880')) d = '0' + d.slice(3);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return /^01[3-9][0-9]{8}$/.test(d) ? d : '';
}
const intl = local => '88' + local; // 8801712345678
const e164 = local => '+88' + local; // +8801712345678
const today = () => new Date().toISOString().slice(0, 10);

// sliding-window limits per IP (in memory)
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) {
    const fresh = v.filter(t => now - t < 3600_000);
    if (fresh.length === 0) hits.delete(k);
    else hits.set(k, fresh);
  }
}, 600_000).unref();

function clientIp(req) {
  const remote = req.socket.remoteAddress || '';
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1' ? fwd || remote : remote; // only trust nginx
}

/* ------------------------------------------------------------------ SMS */
let smsCache = { at: 0, cfg: null };
async function smsConfig() {
  if (Date.now() - smsCache.at < 30_000 && smsCache.cfg) return smsCache.cfg;
  const snap = await db.collection('adminConfig').doc('sms').get();
  smsCache = { at: Date.now(), cfg: snap.exists ? snap.data() : null };
  return smsCache.cfg;
}

// SMS gateway: Preveia Air (https://air.preveia.com, API guide v1, Dec 2026).  POST /v1/sms  { to, text }  ->  201 + the message.
// The key (pva_...) is set in Admin -> Integrations -> SMS. Preveia Air assigns the sending number itself (no sender ID).
const PREVEIA_BASE = String(process.env.PREVEIA_BASE_URL || 'https://air.preveia.com').replace(/\/+$/, '');

async function sendSms(local, message) {
  const cfg = await smsConfig();
  if (!cfg || !cfg.isActive || !cfg.apiKey) throw new Error('SMS gateway is not set up or not ACTIVE (Admin -> Integrations -> SMS).');
  if (cfg.provider !== 'preveia') throw new Error(`SMS gateway is set to "${cfg.provider}". Choose Preveia Air and paste its key in Admin -> Integrations -> SMS.`);
  const key = String(cfg.apiKey).trim();
  // One key per message. It stays the SAME on a retry of this message (so a timeout can never send two codes) and is new for the next code.
  const idempotencyKey = 'otp-' + crypto.randomUUID();

  let lastError = 'unknown error';
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise(r => setTimeout(r, 1000 * 2 ** (attempt - 1))); // wait 1 s, then 2 s
    let res;
    let body = null;
    try {
      res = await fetch(`${PREVEIA_BASE}/v1/sms`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Idempotency-Key': idempotencyKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: local, text: message }),
        signal: AbortSignal.timeout(15_000),
      });
      body = await res.json().catch(() => null);
    } catch (e) {
      lastError = `network error: ${e.message}`; // timeout / no connection: retry with the same key
      continue;
    }
    if (res.status === 201) {
      if (body && body.status === 'failed') throw new Error(`SMS gateway (preveia) accepted the message but it failed: ${body.error || 'no reason given'}`);
      return;
    }
    const detail = body && body.detail ? body.detail : '';
    lastError = `HTTP ${res.status}${detail ? ': ' + detail : ''}`;
    // 5xx / 503: try again. Everything else (400 401 402 403 409 422 429) will not change by retrying right now.
    if (res.status < 500) break;
  }
  throw new Error(`SMS gateway (preveia) refused the message: ${lastError}`);
}

const smsText = code => `Foodio: your login code is ${code}. Valid for 5 minutes. Do not share it with anyone.`;

/* ------------------------------------------------------------------ accounts */
async function tokenFor(uid, local) {
  return auth.createCustomToken(uid, { phone: local }); // the verified number rides inside the login (database rules read it)
}

/** The account that already owns this number, or null */
async function existingAccount(local) {
  const snap = await db.collection('phones').doc(local).get();
  const uid = snap.exists ? snap.data().uid : '';
  if (uid) {
    try {
      const u = await auth.getUser(uid);
      if (u.disabled) return { disabled: true };
      if (!u.phoneNumber) await auth.updateUser(uid, { phoneNumber: e164(local) }).catch(() => {});
      await snap.ref.set({ verified: true, verifiedAt: Date.now() }, { merge: true });
      return { uid };
    } catch (e) {
      if (e.code !== 'auth/user-not-found') throw e;
      // the login record was deleted: the number is free again (the phone record is rebuilt on the next sign-up)
      await snap.ref.delete().catch(() => {});
      return null;
    }
  }
  // a number that exists in Firebase Auth but has no phone record (interrupted sign-up): reuse that account
  try {
    const u = await auth.getUserByPhoneNumber(e164(local));
    await db.collection('phones').doc(local).set({ uid: u.uid, verified: true, createdAt: Date.now() }, { merge: true });
    return u.disabled ? { disabled: true } : { uid: u.uid };
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
    return null;
  }
}

async function createAccount(local, name) {
  const uid = `p${local}`;
  let user;
  try {
    user = await auth.createUser({ uid, phoneNumber: e164(local), displayName: name });
  } catch (e) {
    if (e.code === 'auth/uid-already-exists') user = await auth.getUser(uid);
    else if (e.code === 'auth/phone-number-already-exists') user = await auth.getUserByPhoneNumber(e164(local));
    else throw e;
  }
  try {
    await db.collection('phones').doc(local).create({ uid: user.uid, verified: true, createdAt: Date.now() });
  } catch {
    // someone else created it a moment ago: use that one
    const snap = await db.collection('phones').doc(local).get();
    if (snap.exists && snap.data().uid) return snap.data().uid;
  }
  return user.uid;
}

/* ------------------------------------------------------------------ endpoints */
const INVALID_PHONE = [400, { error: 'invalid_phone', message: 'Enter a valid Bangladeshi mobile number (01XXXXXXXXX).' }];

async function send(body, ip) {
  const local = normalizePhone(body.phone);
  if (!local) return INVALID_PHONE;
  return issueCode(local, ip);
}

/** Make a code for this number and SMS it (all the limits live here) */
async function issueCode(local, ip) {
  if (limited(`send:${ip}`, 20, 3600_000)) return [429, { error: 'too_many', message: 'Too many requests. Please try again later.' }];

  const stat = db.collection('otpStats').doc(today());
  const sentToday = (await stat.get()).data()?.sent || 0;
  if (sentToday >= DAILY_CAP) {
    console.warn('DAILY SMS CAP REACHED:', sentToday);
    return [503, { error: 'busy', message: 'We can not send codes right now. Please try again later.' }];
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const ref = db.collection('otpRequests').doc(local);
  const now = Date.now();
  const gate = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    const d = cur.exists ? cur.data() : {};
    if (d.sentAt && now - d.sentAt < RESEND_MS) return { wait: Math.ceil((RESEND_MS - (now - d.sentAt)) / 1000) };
    const inWindow = d.windowStart && now - d.windowStart < 3600_000;
    const count = inWindow ? d.count || 0 : 0;
    if (count >= MAX_PER_HOUR) return { tooMany: true };
    tx.set(ref, {
      codeHash: hmac(`${local}:${code}`),
      expiresAt: now + CODE_TTL_MS,
      attempts: 0,
      sentAt: now,
      windowStart: inWindow ? d.windowStart : now,
      count: count + 1,
    });
    return {};
  });
  if (gate.wait) return [429, { error: 'wait', retryAfter: gate.wait, message: `Please wait ${gate.wait}s before asking for a new code.` }];
  if (gate.tooMany) return [429, { error: 'too_many', message: 'Too many codes for this number. Please try again in an hour.' }];

  try {
    await sendSms(local, smsText(code));
  } catch (e) {
    console.error('SMS failed:', e.message);
    await ref.set({ sentAt: 0, expiresAt: 0 }, { merge: true }).catch(() => {}); // let him try again at once
    // 503, not 502: Cloudflare replaces an origin 502 with its own error page, and the app would then only show "Something went wrong".
    return [503, { error: 'sms_failed', message: 'We could not send the SMS. Please try again in a moment.' }];
  }
  await stat.set({ sent: FieldValue.increment(1) }, { merge: true }).catch(() => {});
  console.log(`[${new Date().toISOString()}] code sent to ${local.slice(0, 5)}*****${local.slice(-2)}`);
  return [200, { ok: true, retryAfter: RESEND_MS / 1000 }];
}

/** Check the code for this number. Returns null when it is right (and uses it up), otherwise the error answer. */
async function checkCode(local, code, ip) {
  if (limited(`verify:${ip}`, 60, 600_000)) return [429, { error: 'too_many', message: 'Too many tries. Please wait a few minutes.' }];

  const ref = db.collection('otpRequests').doc(local);
  const result = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    const d = cur.exists ? cur.data() : null;
    if (!d || !d.codeHash || Date.now() > d.expiresAt) return { error: 'expired' };
    if ((d.attempts || 0) >= MAX_ATTEMPTS) return { error: 'locked' };
    if (!safeEqual(d.codeHash, hmac(`${local}:${code}`))) {
      tx.update(ref, { attempts: (d.attempts || 0) + 1 });
      return { error: 'wrong', left: MAX_ATTEMPTS - (d.attempts || 0) - 1 };
    }
    tx.update(ref, { codeHash: FieldValue.delete(), expiresAt: 0 }); // a code works once
    return { ok: true };
  });
  if (result.error === 'expired') return [400, { error: 'expired', message: 'This code has expired. Please ask for a new one.' }];
  if (result.error === 'locked') return [429, { error: 'locked', message: 'Too many wrong codes. Please ask for a new code.' }];
  if (result.error === 'wrong') return [400, { error: 'wrong', message: result.left > 0 ? `Wrong code. ${result.left} tries left.` : 'Wrong code. Please ask for a new one.' }];
  return null;
}

async function verify(body, ip) {
  const local = normalizePhone(body.phone);
  const code = String(body.code || '').replace(/\D/g, '');
  if (!local || code.length !== 6) return [400, { error: 'invalid', message: 'Enter the 6-digit code.' }];
  const bad = await checkCode(local, code, ip);
  if (bad) return bad;

  const acc = await existingAccount(local);
  if (acc?.disabled) return [403, { error: 'disabled', message: 'This account has been suspended. Please contact Foodio support.' }];
  if (acc?.uid) return [200, { ok: true, token: await tokenFor(acc.uid, local), isNew: false }];

  // new number: he proved it, now he tells us his name (the proof travels in a signed ticket for 10 minutes)
  const payload = Buffer.from(JSON.stringify({ p: local, e: Date.now() + TICKET_TTL_MS })).toString('base64url');
  return [200, { ok: true, needName: true, ticket: `${payload}.${hmac(payload)}` }];
}

async function complete(body, ip) {
  if (limited(`complete:${ip}`, 20, 3600_000)) return [429, { error: 'too_many', message: 'Too many tries. Please wait.' }];
  const [payload, sig] = String(body.ticket || '').split('.');
  if (!payload || !sig || !safeEqual(sig, hmac(payload))) return [400, { error: 'bad_ticket', message: 'Please start again.' }];
  let t;
  try {
    t = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return [400, { error: 'bad_ticket', message: 'Please start again.' }];
  }
  if (!t.p || Date.now() > t.e) return [400, { error: 'expired', message: 'This took too long. Please start again.' }];
  const name = String(body.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
  if (name.length < 2) return [400, { error: 'invalid_name', message: 'Please enter your name.' }];

  const acc = await existingAccount(t.p);
  const uid = acc?.uid || (await createAccount(t.p, name));
  return [200, { ok: true, token: await tokenFor(uid, t.p), isNew: !acc?.uid }];
}

/* ------------------------------------------------------------------ verify a number for an account that is already signed in (Google ...) */
async function signedInUid(req) {
  const m = /^Bearer (.+)$/.exec(String(req.headers.authorization || ''));
  if (!m) return null;
  try {
    return (await auth.verifyIdToken(m[1])).uid;
  } catch {
    return null;
  }
}

const NUMBER_TAKEN = [
  409,
  {
    error: 'number_taken',
    message: 'This number already has a Foodio account. Log in with your mobile number to use it, or enter a different number.',
  },
];

/** Does ANOTHER account own this number? (an old, never-verified phone record does not count: whoever proves the number now gets it) */
async function takenByOther(local, uid) {
  const snap = await db.collection('phones').doc(local).get();
  if (snap.exists && snap.data().uid && snap.data().uid !== uid && snap.data().verified === true) return true;
  try {
    const u = await auth.getUserByPhoneNumber(e164(local));
    if (u.uid !== uid) return true;
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
  }
  return false;
}

async function sendLink(body, ip, req) {
  const uid = await signedInUid(req);
  if (!uid) return [401, { error: 'login_required', message: 'Please log in first.' }];
  const local = normalizePhone(body.phone);
  if (!local) return INVALID_PHONE;
  const me = await auth.getUser(uid);
  if (me.customClaims?.phone) return [400, { error: 'already_verified', message: 'Your mobile number is already verified.' }];
  if (await takenByOther(local, uid)) return NUMBER_TAKEN;
  return issueCode(local, ip);
}

async function link(body, ip, req) {
  const uid = await signedInUid(req);
  if (!uid) return [401, { error: 'login_required', message: 'Please log in first.' }];
  const local = normalizePhone(body.phone);
  const code = String(body.code || '').replace(/\D/g, '');
  if (!local || code.length !== 6) return [400, { error: 'invalid', message: 'Enter the 6-digit code.' }];
  const me = await auth.getUser(uid);
  if (me.customClaims?.phone) return [400, { error: 'already_verified', message: 'Your mobile number is already verified.' }];

  const bad = await checkCode(local, code, ip);
  if (bad) return bad;
  if (await takenByOther(local, uid)) return NUMBER_TAKEN;

  // claim the number for THIS account
  await db.collection('phones').doc(local).set({ uid, verified: true, createdAt: Date.now() });
  try {
    await auth.updateUser(uid, { phoneNumber: e164(local) });
  } catch (e) {
    if (e.code === 'auth/phone-number-already-exists') {
      await db.collection('phones').doc(local).delete().catch(() => {});
      return NUMBER_TAKEN;
    }
    throw e;
  }
  await auth.setCustomUserClaims(uid, { ...(me.customClaims || {}), phone: local }); // the database rules read this to allow orders
  console.log(`[${new Date().toISOString()}] number ${local.slice(0, 5)}*****${local.slice(-2)} linked to account ${uid.slice(0, 6)}...`);
  return [200, { ok: true, phone: local }];
}

/* ------------------------------------------------------------------ http */
const routes = {
  '/api/otp/send': send,
  '/api/otp/verify': verify,
  '/api/otp/complete': complete,
  '/api/otp/send-link': sendLink,
  '/api/otp/link': link,
};

const server = http.createServer((req, res) => {
  const origin = req.headers.origin || '';
  if (ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  const reply = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(obj));
  };
  const path = (req.url || '').split('?')[0];

  if (req.method === 'OPTIONS') return reply(204, {});
  if (req.method === 'GET' && path === '/api/otp/health') return reply(200, { ok: true });
  const handler = routes[path];
  if (req.method !== 'POST' || !handler) return reply(404, { error: 'not_found' });

  let raw = '';
  req.on('data', c => {
    raw += c;
    if (raw.length > 4096) req.destroy();
  });
  req.on('end', async () => {
    let body = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      return reply(400, { error: 'bad_json' });
    }
    try {
      const [status, obj] = await handler(body, clientIp(req), req);
      reply(status, obj);
    } catch (e) {
      console.error('OTP error:', e);
      reply(500, { error: 'server', message: 'Something went wrong. Please try again.' });
    }
  });
});

const testIdx = process.argv.indexOf('--test');
if (testIdx > -1) {
  const local = normalizePhone(process.argv[testIdx + 1]);
  if (!local) {
    console.error('Usage: node otp-api.js --test 01XXXXXXXXX');
    process.exit(1);
  }
  sendSms(local, smsText('123456'))
    .then(() => {
      console.log('Test SMS accepted by the gateway. Check the phone.');
      process.exit(0);
    })
    .catch(e => {
      console.error('FAILED:', e.message);
      process.exit(1);
    });
} else {
  server.listen(PORT, '127.0.0.1', () => console.log(`Foodio OTP server on 127.0.0.1:${PORT}`));
}
