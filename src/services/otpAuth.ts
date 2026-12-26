/**
 * Mobile-number login (SMS code). The server is push-worker/otp-api.js (nginx forwards /api/otp/ to it).
 * One mobile number = one account: the server checks the code, then logs the person into the account that
 * owns the number (or, for a new number, creates it after asking his name).
 */
import { Capacitor } from '@capacitor/core';
import { auth } from './firebase';

// On the website the call goes to the same site; the Android app has no "same site", so it calls the full address.
const API_BASE: string = Capacitor.isNativePlatform() ? ((import.meta as any).env?.VITE_API_BASE as string) || 'https://usefoodio.com' : '';

export class OtpError extends Error {
  code: string;
  retryAfter?: number;
  constructor(message: string, code: string, retryAfter?: number) {
    super(message);
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

async function call<T>(path: string, body: Record<string, unknown>, withLogin = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (withLogin) {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new OtpError('Please log in first.', 'login_required');
    headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  } catch {
    throw new OtpError('Could not reach Foodio. Please check your internet and try again.', 'network');
  }
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    /* not json */
  }
  if (!res.ok || data.error) {
    throw new OtpError(data.message || 'Something went wrong. Please try again.', data.error || 'server', data.retryAfter);
  }
  return data as T;
}

/** Ask for a code by SMS. Resolves with how many seconds he must wait before asking again. */
export async function requestOtp(phone: string): Promise<number> {
  const r = await call<{ retryAfter?: number }>('/api/otp/send', { phone });
  return r.retryAfter || 60;
}

export type VerifyResult = { kind: 'token'; token: string } | { kind: 'needName'; ticket: string };

/** Check the code. An existing number gets a login token; a new number must now give his name. */
export async function verifyOtp(phone: string, code: string): Promise<VerifyResult> {
  const r = await call<{ token?: string; needName?: boolean; ticket?: string }>('/api/otp/verify', { phone, code });
  if (r.token) return { kind: 'token', token: r.token };
  if (r.needName && r.ticket) return { kind: 'needName', ticket: r.ticket };
  throw new OtpError('Something went wrong. Please try again.', 'server');
}

/** New number: create the account with his name and get the login token. */
export async function completeSignup(ticket: string, name: string): Promise<string> {
  const r = await call<{ token: string }>('/api/otp/complete', { ticket, name });
  return r.token;
}

/** A signed-in account without a verified number (Google ...): ask for the SMS code. */
export async function requestLinkOtp(phone: string): Promise<number> {
  const r = await call<{ retryAfter?: number }>('/api/otp/send-link', { phone }, true);
  return r.retryAfter || 60;
}

/** Check the code and lock the number to THIS account. Afterwards the login token must be refreshed (AuthContext does it). */
export async function confirmLinkOtp(phone: string, code: string): Promise<void> {
  await call('/api/otp/link', { phone, code }, true);
}
