/**
 * Payout requests for riders AND restaurants (Firestore collection `payoutRequests/{autoId}`).
 *
 * Flow:
 *   1. A rider / restaurant sends a request with the amount and where to send the money
 *      (MFS wallet or bank account). It is always created as "pending".
 *   2. The admin sees it in Admin -> Payout Requests, sends the money outside the app, then marks it
 *      "paid" (with the bKash / bank reference) or "rejected" (with a reason).
 *   3. The portals listen live, so the balance cards update the moment the admin acts.
 *
 * Balance rule (same everywhere):
 *   available = earned - (pending + paid requests).   A rejected request gives the money back.
 *   - rider earned      = sum of riderEarnings.total
 *   - restaurant earned = sum of completed orders' subtotal minus the platform commission
 */
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { sumRestaurantPayable } from './ledger';

export const PAYOUTS_COLLECTION = 'payoutRequests';
export const MIN_PAYOUT = 100;
export const DEFAULT_COMMISSION_PERCENT = 15;

export type PayoutEntityType = 'rider' | 'restaurant';
export type PayoutChannel = 'mfs' | 'bank';
export type MfsProvider = 'bkash' | 'nagad' | 'rocket' | 'upay';
export type WalletKind = 'personal' | 'agent' | 'merchant';
export type PayoutStatus = 'pending' | 'paid' | 'rejected';

export const MFS_LABEL: Record<MfsProvider, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  upay: 'Upay',
};

export interface PayoutRequest {
  id: string;
  entityType: PayoutEntityType;
  ownerUid: string; // Firebase Auth uid of the rider / partner account
  entityId: string; // RIDER-101 / restaurant id
  entityName: string;
  amount: number;
  channel: PayoutChannel;
  accountHolderName: string;
  contactPhone: string;
  note?: string;
  // MFS
  mfsProvider?: MfsProvider;
  walletKind?: WalletKind;
  walletNumber?: string;
  // Bank
  bankName?: string;
  branchName?: string;
  accountNumber?: string;
  routingNumber?: string;
  // Lifecycle
  status: PayoutStatus;
  createdAt: number;
  // Filled by the admin
  processedAt?: number;
  processedBy?: string;
  referenceNumber?: string;
  adminNote?: string;
}

/** What the rider / restaurant fills in. */
export type PayoutInput = Pick<
  PayoutRequest,
  | 'amount'
  | 'channel'
  | 'accountHolderName'
  | 'contactPhone'
  | 'note'
  | 'mfsProvider'
  | 'walletKind'
  | 'walletNumber'
  | 'bankName'
  | 'branchName'
  | 'accountNumber'
  | 'routingNumber'
>;

const MOBILE_RE = /^01[3-9]\d{8}$/;

export function validatePayoutInput(i: PayoutInput): string | null {
  const amount = Math.floor(Number(i.amount));
  if (!Number.isFinite(amount) || amount < MIN_PAYOUT) return `Minimum payout is ৳${MIN_PAYOUT}.`;
  if (!i.accountHolderName.trim()) return 'Enter the account holder name.';
  if (!MOBILE_RE.test(i.contactPhone)) return 'Enter a valid contact mobile number (01XXXXXXXXX).';
  if (i.channel === 'mfs') {
    if (!i.mfsProvider) return 'Choose bKash, Nagad, Rocket or Upay.';
    if (!i.walletKind) return 'Choose the wallet type (Personal / Agent / Merchant).';
    if (!MOBILE_RE.test(i.walletNumber || '')) return 'Enter a valid wallet number (01XXXXXXXXX).';
  } else {
    if (!(i.bankName || '').trim()) return 'Enter the bank name.';
    if (!(i.branchName || '').trim()) return 'Enter the branch name.';
    if (!/^[0-9A-Za-z-]{6,30}$/.test(i.accountNumber || '')) return 'Enter a valid bank account number.';
    if (i.routingNumber && !/^\d{9}$/.test(i.routingNumber)) return 'Routing number must be 9 digits (or leave it empty).';
  }
  return null;
}

/** Short one-line description of where the money goes (tables, notifications). */
export function describeAccount(p: Pick<PayoutRequest, 'channel' | 'mfsProvider' | 'walletKind' | 'walletNumber' | 'bankName' | 'branchName' | 'accountNumber'>): string {
  if (p.channel === 'mfs') {
    const kind = p.walletKind ? ` ${p.walletKind}` : '';
    return `${MFS_LABEL[p.mfsProvider || 'bkash']}${kind} • ${p.walletNumber || ''}`;
  }
  return `${p.bankName || 'Bank'}, ${p.branchName || ''} • A/C ${p.accountNumber || ''}`;
}

export function maskAccountNumber(n?: string): string {
  if (!n) return '';
  return n.length <= 5 ? n : `${n.slice(0, 3)}${'*'.repeat(Math.max(2, n.length - 6))}${n.slice(-3)}`;
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export async function createPayoutRequest(
  owner: { entityType: PayoutEntityType; ownerUid: string; entityId: string; entityName: string },
  input: PayoutInput
): Promise<void> {
  const err = validatePayoutInput(input);
  if (err) throw new Error(err);
  if (!owner.ownerUid) throw new Error('Please sign in again.');

  const data: Record<string, any> = {
    entityType: owner.entityType,
    ownerUid: owner.ownerUid,
    entityId: owner.entityId,
    entityName: owner.entityName,
    amount: Math.floor(Number(input.amount)),
    channel: input.channel,
    accountHolderName: input.accountHolderName.trim(),
    contactPhone: input.contactPhone,
    status: 'pending',
    createdAt: Date.now(),
  };
  if (input.note?.trim()) data.note = input.note.trim().slice(0, 300);
  if (input.channel === 'mfs') {
    data.mfsProvider = input.mfsProvider;
    data.walletKind = input.walletKind;
    data.walletNumber = input.walletNumber;
  } else {
    data.bankName = (input.bankName || '').trim();
    data.branchName = (input.branchName || '').trim();
    data.accountNumber = input.accountNumber;
    if (input.routingNumber) data.routingNumber = input.routingNumber;
  }
  await addDoc(collection(db, PAYOUTS_COLLECTION), data);
}

/** Admin: mark a request as paid (money was sent outside the app). */
export async function markPayoutPaid(id: string, referenceNumber: string, adminNote: string, adminEmail: string): Promise<void> {
  if (!referenceNumber.trim()) throw new Error('Enter the transaction / reference number.');
  await setDoc(
    doc(db, PAYOUTS_COLLECTION, id),
    {
      status: 'paid',
      processedAt: Date.now(),
      processedBy: adminEmail,
      referenceNumber: referenceNumber.trim(),
      adminNote: adminNote.trim(),
    },
    { merge: true }
  );
}

/** Admin: reject a request. The amount becomes available to the rider / restaurant again. */
export async function rejectPayout(id: string, reason: string, adminEmail: string): Promise<void> {
  if (!reason.trim()) throw new Error('Write the reason so the partner knows why.');
  await setDoc(
    doc(db, PAYOUTS_COLLECTION, id),
    { status: 'rejected', processedAt: Date.now(), processedBy: adminEmail, adminNote: reason.trim() },
    { merge: true }
  );
}

// ---------------------------------------------------------------------------
// Live reads
// ---------------------------------------------------------------------------

const sortNewest = (rows: PayoutRequest[]) => rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

/** This rider's / restaurant's own requests. */
export function subscribeOwnPayouts(ownerUid: string, onData: (rows: PayoutRequest[]) => void): Unsubscribe {
  try {
    const q = query(collection(db, PAYOUTS_COLLECTION), where('ownerUid', '==', ownerUid));
    return onSnapshot(
      q,
      snap => onData(sortNewest(snap.docs.map(d => ({ ...(d.data() as any), id: d.id } as PayoutRequest)))),
      err => console.warn('Payouts listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start payouts listener:', e);
    return () => {};
  }
}

/** Admin: every request. */
export function subscribeAllPayouts(onData: (rows: PayoutRequest[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, PAYOUTS_COLLECTION),
      snap => onData(sortNewest(snap.docs.map(d => ({ ...(d.data() as any), id: d.id } as PayoutRequest)))),
      err => console.warn('Payouts (admin) listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start admin payouts listener:', e);
    return () => {};
  }
}

// ---------------------------------------------------------------------------
// Balance maths (pure)
// ---------------------------------------------------------------------------

export interface BalanceSummary {
  earned: number;
  pending: number; // requested, waiting for the admin
  paid: number; // already sent
  available: number; // can be requested now
}

export function summarizeBalance(earned: number, payouts: Pick<PayoutRequest, 'amount' | 'status'>[]): BalanceSummary {
  const pending = payouts.filter(p => p.status === 'pending').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const paid = payouts.filter(p => p.status === 'paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  return { earned, pending, paid, available: Math.max(0, earned - pending - paid) };
}

/** Restaurant earnings: completed orders only, subtotal minus the platform commission. */
export function restaurantNetEarned(
  orders: { subtotal?: number; restaurantStatus?: string }[],
  commissionPercent: number
): number {
  // Same formula as every admin screen (services/ledger.ts). A promo never reduces the restaurant's earning.
  return sumRestaurantPayable(orders, commissionPercent);
}

/** Commission % for a restaurant (admin sets it per restaurant, default 15). */
export function commissionFor(restaurant?: { commissionRate?: number } | null): number {
  const r = Number(restaurant?.commissionRate);
  return Number.isFinite(r) && r >= 0 && r < 100 ? r : DEFAULT_COMMISSION_PERCENT;
}

// ---------------------------------------------------------------------------
// Notifications when the admin decides a request
// ---------------------------------------------------------------------------

/**
 * Returns requests that went pending -> paid / rejected since this device last looked (also while the
 * portal was closed). The last seen status per request is kept in localStorage; the very first load only
 * records the current state, so nothing old is announced.
 */
export function detectDecidedPayouts(ownerUid: string, rows: PayoutRequest[]): PayoutRequest[] {
  const key = `foodio_payout_seen_${ownerUid}`;
  let seen: Record<string, string> = {};
  try {
    seen = JSON.parse(localStorage.getItem(key) || '{}');
  } catch {}
  const decided = rows.filter(r => seen[r.id] === 'pending' && r.status !== 'pending');
  const next: Record<string, string> = {};
  rows.forEach(r => (next[r.id] = r.status));
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {}
  return decided;
}

export function payoutNotificationText(p: PayoutRequest): { title: string; message: string } {
  if (p.status === 'paid') {
    return {
      title: `💸 Payout Paid ৳${p.amount.toLocaleString()}`,
      message: `Sent to ${describeAccount(p)}.${p.referenceNumber ? ` Ref: ${p.referenceNumber}.` : ''}`,
    };
  }
  return {
    title: `Payout Rejected ৳${p.amount.toLocaleString()}`,
    message: `${p.adminNote ? `Reason: ${p.adminNote}. ` : ''}The amount is back in your available balance.`,
  };
}
