/**
 * Online payment (EPS). The server is push-worker/pay-api.js (nginx forwards /api/pay/ to it).
 * The browser only asks the server to start a payment and later asks "was it paid?". It can never mark an order paid.
 */
import { Capacitor } from '@capacitor/core';
import { auth } from './firebase';

// The Android app has no "same site", so it would call the full address (online payment is hidden in the app for now).
const API_BASE: string = Capacitor.isNativePlatform() ? ((import.meta as any).env?.VITE_API_BASE as string) || 'https://usefoodio.com' : '';

/** True only on the website and only when the server says online payment is switched on. */
export async function isOnlinePaymentAvailable(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) return false;
  try {
    const res = await fetch(`${API_BASE}/api/pay/config`, { cache: 'no-store' });
    if (!res.ok) return false;
    const j = await res.json();
    return j?.enabled === true;
  } catch {
    return false;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('login_required');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

const MESSAGES: Record<string, string> = {
  login_required: 'Please log in again and try once more.',
  phone_not_verified: 'Please verify your mobile number first.',
  order_changed: 'Prices or the delivery fee just changed at this restaurant. Please go back to the cart and check your order again.',
  coupon_not_reserved: 'Your coupon could not be confirmed. Please remove it and try again.',
  order_exists: 'This order was already placed. Please check My Orders.',
  too_many_open_payments: 'You have several unfinished payments. Please wait a few minutes and try again.',
  online_payment_off: 'Online payment is not available right now. Please choose Cash on Delivery.',
  gateway_unreachable: 'The payment service did not answer. Nothing was charged. Please try again or choose Cash on Delivery.',
  gateway_refused: 'The payment service could not start this payment. Nothing was charged. Please try again or choose Cash on Delivery.',
};

export type StartPayResult = { ok: true; redirectUrl: string; txn: string } | { ok: false; message: string };

export async function startOnlinePayment(draft: Record<string, unknown>): Promise<StartPayResult> {
  try {
    const res = await fetch(`${API_BASE}/api/pay/start`, { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ draft }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j?.redirectUrl) return { ok: true, redirectUrl: j.redirectUrl, txn: j.txn };
    return { ok: false, message: MESSAGES[j?.error] || 'Could not start the payment. Nothing was charged. Please try again.' };
  } catch {
    return { ok: false, message: 'Could not reach the server. Please check your internet connection and try again.' };
  }
}

export type PayStatus = {
  status: 'pending' | 'settling' | 'paid' | 'failed' | 'cancelled' | 'expired' | 'review';
  orderId: string;
  total: number;
  order?: any;
};

export async function getPaymentStatus(txn: string): Promise<PayStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/api/pay/status?txn=${encodeURIComponent(txn)}`, { headers: await authHeaders(), cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as PayStatus;
  } catch {
    return null;
  }
}
