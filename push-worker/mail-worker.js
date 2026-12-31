/**
 * Foodio mail worker.
 * 1) Password reset: a rider / restaurant that forgot its password leaves a request in `passwordResetRequests`; this worker sets a NEW
 *    one-time password and e-mails it (from MAIL_FROM, e.g. no-reply@usefoodio.com) to the e-mail registered on the account.
 * 2) Welcome e-mails:
 * Watches Firestore `mailQueue` (queued by Admin -> Rider applications -> Approve) and e-mails the rider
 * a welcome message with their Rider ID and one-time password. After sending, the password is ERASED from Firestore.
 *
 * Run on your VPS:   npm install && node mail-worker.js        (keep it alive with pm2, see README)
 * Needs ./serviceAccountKey.json (same file as worker.js) and these environment variables:
 *   SMTP_HOST   e.g. smtp-relay.brevo.com / smtp.gmail.com / mail.usefoodio.com
 *   SMTP_PORT   587 (STARTTLS) or 465 (SSL)         default 587
 *   SMTP_USER   SMTP login
 *   SMTP_PASS   SMTP password / app password
 *   MAIL_FROM   e.g. "Foodio <no-reply@usefoodio.com>"
 *   RIDER_PORTAL_URL  optional, default https://usefoodio.com/rider/login
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { randomInt } from 'node:crypto';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import { sendSms, restaurantSms, riderSms } from './sms.js';

const keyPath = process.env.SERVICE_ACCOUNT || new URL('./serviceAccountKey.json', import.meta.url);
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();

for (const k of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM']) {
  if (!process.env[k]) { console.error(`Missing environment variable ${k}`); process.exit(1); }
}
const port = Number(process.env.SMTP_PORT || 587);
const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure: port === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});
const PORTAL = process.env.RIDER_PORTAL_URL || 'https://usefoodio.com/rider/login';
const PARTNER_PORTAL = process.env.PARTNER_PORTAL_URL || 'https://usefoodio.com/partner/login';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function riderWelcome(m) {
  const subject = 'Welcome to Foodio - your rider login';
  const text = [
    `Hello ${m.name},`,
    '',
    'Congratulations! Your Foodio rider application has been approved.',
    '',
    `Rider ID: ${m.riderId}`,
    `Login (Rider ID or phone): ${m.riderId}  /  ${m.phone}`,
    `One-time password: ${m.password}`,
    '',
    `Sign in here: ${PORTAL}`,
    '',
    'This is a ONE-TIME password. When you sign in for the first time, Foodio will ask you to set your own new password.',
    'After that you will be asked to upload your NID (and driving licence for motorcycle/scooter riders).',
    'You can change your password later from Profile > Change Password. Do not share it with anyone.',
    '',
    'Foodio Team',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#111">
  <h2 style="color:#FF3B14;margin:0 0 12px">Welcome to Foodio!</h2>
  <p>Hello ${esc(m.name)},</p>
  <p>Congratulations! Your rider application has been <b>approved</b>. Here are your login details:</p>
  <table style="border-collapse:collapse;margin:12px 0;font-size:15px">
    <tr><td style="padding:6px 12px 6px 0;color:#666">Rider ID</td><td><b>${esc(m.riderId)}</b></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#666">Phone</td><td><b>${esc(m.phone)}</b></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#666">One-time password</td><td><b style="font-family:monospace;font-size:16px">${esc(m.password)}</b></td></tr>
  </table>
  <p><a href="${esc(PORTAL)}" style="background:#FF3B14;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Open Rider Portal</a></p>
  <p style="font-size:13px;color:#555">This is a <b>one-time password</b>. When you sign in for the first time you will be asked to set your own new password, then to upload your NID (and driving licence for motorcycle/scooter riders). You can change your password later from Profile &rarr; Change Password. Never share it.</p>
  <p style="font-size:13px;color:#555">- Foodio Team</p></div>`;
  return { subject, text, html };
}

function restaurantWelcome(m) {
  const subject = `Welcome onboard, ${m.restaurantName}! Your Foodio login`;
  const text = [
    `Hello ${m.name},`,
    '',
    `Congratulations! ${m.restaurantName} has been approved as a Foodio restaurant partner.`,
    '',
    `Login (phone number): ${m.phone}`,
    `One-time password: ${m.password}`,
    '',
    `Sign in here: ${PARTNER_PORTAL}`,
    '',
    'This is a ONE-TIME password. When you sign in for the first time, Foodio will ask you to set your own new password.',
    'Then add your menu items and set your restaurant to Open to start receiving orders. Do not share your password with anyone.',
    '',
    'Foodio Team',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#111">
  <h2 style="color:#FF3B14;margin:0 0 12px">Welcome to Foodio!</h2>
  <p>Hello ${esc(m.name)},</p>
  <p>Congratulations! <b>${esc(m.restaurantName)}</b> has been <b>approved</b> as a Foodio restaurant partner. Here are your login details:</p>
  <table style="border-collapse:collapse;margin:12px 0;font-size:15px">
    <tr><td style="padding:6px 12px 6px 0;color:#666">Login (phone)</td><td><b>${esc(m.phone)}</b></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#666">One-time password</td><td><b style="font-family:monospace;font-size:16px">${esc(m.password)}</b></td></tr>
  </table>
  <p><a href="${esc(PARTNER_PORTAL)}" style="background:#FF3B14;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Open Partner Portal</a></p>
  <p style="font-size:13px;color:#555">This is a <b>one-time password</b>. When you sign in for the first time you will be asked to set your own new password. Then add your menu items and set your restaurant to <b>Open</b> to start receiving orders. Never share your password.</p>
  <p style="font-size:13px;color:#555">- Foodio Team</p></div>`;
  return { subject, text, html };
}

async function handle(ref, m) {
  // Claim it first, so a restart or a second worker never sends the same e-mail twice.
  const claimed = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    if (!cur.exists || cur.data().status !== 'pending') return false;
    tx.update(ref, { status: 'sending' });
    return true;
  });
  if (!claimed) return;
  // E-mail and SMS are sent separately, so one failing does not stop the other.
  const result = {};
  const errors = [];
  const attempt = async (key, send) => {
    try {
      await send();
      result[key] = 'sent';
      console.log(`Sent welcome ${key} for`, ref.id);
    } catch (e) {
      result[key] = 'failed';
      errors.push(`${key}: ${e.message}`);
      console.error(`Welcome ${key} failed for`, ref.id, e.message);
    }
  };
  if (m.type !== 'rider-welcome' && m.type !== 'restaurant-welcome') errors.push('Unknown mail type');
  else {
    if (m.to) {
      await attempt('email', () => {
        const { subject, text, html } = m.type === 'restaurant-welcome' ? restaurantWelcome(m) : riderWelcome(m);
        return transport.sendMail({ from: process.env.MAIL_FROM, to: m.to, subject, text, html });
      });
    }
    if (m.sendSms) await attempt('sms', () => sendSms(db, m.phone, m.type === 'rider-welcome' ? riderSms(m, PORTAL) : restaurantSms(m, PARTNER_PORTAL)));
  }
  // Either way the password is erased from the database; the admin was shown it once and can reset it.
  await ref
    .update({
      status: errors.length ? 'failed' : 'sent',
      ...result,
      ...(errors.length ? { error: errors.join(' | ').slice(0, 300) } : {}),
      sentAt: Date.now(),
      password: FieldValue.delete(),
    })
    .catch(e => console.error('Could not update mailQueue:', e.message));
}


// ----------------------------------------------------------------------------- password reset

const RESET_COOLDOWN_MS = 10 * 60 * 1000; // one reset e-mail per account every 10 minutes (stops spam / lock-out abuse)
const OTP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const oneTimePassword = (n = 10) => Array.from({ length: n }, () => OTP_ALPHABET[randomInt(OTP_ALPHABET.length)]).join('');
const looksLikeEmail = v => typeof v === 'string' && v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

// Same rules as src/services/portalAuth.ts -> loginKey() and customerAuth.ts -> normalizePhone()
function normalizePhone(input) {
  let d = String(input || '').replace(/[^0-9]/g, '');
  if (d.startsWith('880')) d = '0' + d.slice(3);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
}
function loginKey(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return '';
  if (/^[+0-9()\s-]+$/.test(v)) {
    const phone = normalizePhone(v);
    if (phone) return phone;
  }
  return v.replace(/\s+/g, '').replace(/[^a-z0-9._-]/g, '_').slice(0, 120);
}

function resetMail(role, name, password) {
  const portal = role === 'rider' ? PORTAL : PARTNER_PORTAL;
  const who = role === 'rider' ? 'rider' : 'restaurant partner';
  const subject = 'Your Foodio one-time password';
  const text = [
    `Hello ${name || 'there'},`,
    '',
    `We received a request to reset the password of your Foodio ${who} account.`,
    '',
    `Your one-time password: ${password}`,
    '',
    `Sign in here: ${portal}`,
    'You will be asked to choose your own new password right after you sign in.',
    '',
    'Your old password no longer works. If you did NOT ask for this, contact Foodio Support immediately: support@usefoodio.com / +880 09617-00-88-77.',
    'Never share this password with anyone. Foodio will never ask you for it.',
    '',
    'Foodio Team',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#111">
  <h2 style="color:#FF3B14;margin:0 0 12px">Your one-time password</h2>
  <p>Hello ${esc(name || 'there')},</p>
  <p>We received a request to reset the password of your Foodio ${who} account.</p>
  <p style="font-size:15px;margin:14px 0">One-time password:<br><b style="font-family:monospace;font-size:20px;letter-spacing:1px">${esc(password)}</b></p>
  <p><a href="${esc(portal)}" style="background:#FF3B14;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Sign in</a></p>
  <p style="font-size:13px;color:#555">You will be asked to choose your own new password right after you sign in.</p>
  <p style="font-size:13px;color:#b91c1c">Your old password no longer works. If you did <b>not</b> ask for this, contact Foodio Support immediately: support@usefoodio.com / +880 09617-00-88-77. Never share this password.</p>
  <p style="font-size:13px;color:#555">- Foodio Team</p></div>`;
  return { subject, text, html };
}

async function handleReset(ref, r) {
  // Claim it first, so a restart or a second worker never handles the same request twice.
  const claimed = await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    if (!cur.exists || cur.data().status !== 'pending') return false;
    tx.update(ref, { status: 'working' });
    return true;
  });
  if (!claimed) return;
  const done = () => ref.delete().catch(() => {});
  try {
    const role = r.role === 'rider' ? 'rider' : r.role === 'partner' ? 'partner' : '';
    const key = loginKey(r.identifier);
    if (!role || !key) return await done();

    // 1) login key -> account (the same lookup the sign-in page does)
    const keyDoc = await db.collection('portalLogins').doc(`${role}_${key}`).get();
    if (!keyDoc.exists || keyDoc.data().role !== role || !keyDoc.data().uid) {
      console.log(`Reset: no ${role} account for the given ID (ignored)`);
      return await done(); // the browser is never told whether an account exists
    }
    const uid = keyDoc.data().uid;
    const profSnap = await db.collection(role === 'rider' ? 'riders' : 'merchants').doc(uid).get();
    const prof = profSnap.exists ? profSnap.data() : null;
    if (!prof || prof.status === 'Suspended') return await done();
    const to = String(prof.email || '').trim();
    if (!looksLikeEmail(to)) {
      console.warn(`Reset: ${role} ${uid} has no valid registered e-mail - ask the admin to set a password (Admin panel)`);
      return await done();
    }

    // 2) cooldown
    const logRef = db.collection('passwordResetLog').doc(`${role}_${uid}`);
    const last = (await logRef.get()).data()?.lastAt || 0;
    if (Date.now() - last < RESET_COOLDOWN_MS) {
      console.log(`Reset: ${role} ${uid} asked again within 10 minutes (ignored)`);
      return await done();
    }

    // 3) new one-time password, then mail it. The password only exists in this process's memory.
    const password = oneTimePassword(10);
    await getAuth().updateUser(uid, { password });
    await getAuth().revokeRefreshTokens(uid).catch(() => {}); // sign out other devices
    await profSnap.ref.set({ mustChangePassword: true }, { merge: true }); // they must choose their own password at the next sign-in
    const { subject, text, html } = resetMail(role, role === 'rider' ? prof.name : prof.ownerName, password);
    await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text, html });
    await logRef.set({ lastAt: Date.now(), role });
    console.log(`Reset: one-time password e-mailed to the ${role} account ${uid}`);
    await done();
  } catch (e) {
    console.error('Password reset failed:', e.message);
    await done();
  }
}

db.collection('passwordResetRequests').where('status', '==', 'pending').onSnapshot(
  snap => snap.docChanges().forEach(ch => { if (ch.type !== 'removed') handleReset(ch.doc.ref, ch.doc.data()); }),
  err => console.error('passwordResetRequests listener error:', err.message)
);

db.collection('mailQueue').where('status', '==', 'pending').onSnapshot(
  snap => snap.docChanges().forEach(ch => { if (ch.type !== 'removed') handle(ch.doc.ref, ch.doc.data()); }),
  err => console.error('mailQueue listener error:', err.message)
);
console.log('Foodio mail worker running...');
