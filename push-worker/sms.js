/** SMS through Preveia Air, using the key from Admin -> Integrations -> SMS (Firestore adminConfig/sms). */
import { randomUUID } from 'node:crypto';

const BASE = String(process.env.PREVEIA_BASE_URL || 'https://air.preveia.com').replace(/\/+$/, '');

export async function sendSms(db, phone, text) {
  let to = String(phone || '').replace(/[^0-9]/g, '');
  if (to.startsWith('880')) to = '0' + to.slice(3);
  if (!/^01[3-9][0-9]{8}$/.test(to)) throw new Error('Not a Bangladeshi mobile number.');
  const cfg = (await db.collection('adminConfig').doc('sms').get()).data();
  if (!cfg?.isActive || !cfg.apiKey || cfg.provider !== 'preveia') throw new Error('Preveia Air is not set up or not ACTIVE (Admin -> Integrations -> SMS).');
  const res = await fetch(`${BASE}/v1/sms`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${String(cfg.apiKey).trim()}`, 'Idempotency-Key': 'welcome-' + randomUUID(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, text }),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => null);
  if (res.status !== 201 || body?.status === 'failed') throw new Error(`SMS gateway refused the message (HTTP ${res.status}) ${body?.detail || body?.error || ''}`);
}

export function restaurantSms(m, portal) {
  // Plain English letters keep the SMS short and cheap; a Bangla restaurant name is replaced.
  const name = /^[\x20-\x7E]+$/.test(m.restaurantName || '') ? m.restaurantName.slice(0, 30) : 'Your restaurant';
  return `Welcome onboard Foodio! ${name} is now our partner. Login: ${portal} Phone: ${m.phone} One-time password: ${m.password} Change it after first login.`;
}

export function riderSms(m, portal) {
  return `Welcome to Foodio! You are now a rider. Login: ${portal} Phone: ${m.phone} One-time password: ${m.password} Change it after first login.`;
}
