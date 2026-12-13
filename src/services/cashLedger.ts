/**
 * Rider cash ledger (cash on delivery).
 *
 * On a cash-on-delivery order the RIDER collects the customer's money. That cash belongs to Foodio (the restaurant is paid
 * from the settlements) until the rider hands it over. This ledger answers "how much cash is each rider holding right now?":
 *
 *   cash collected   = total of the rider's DELIVERED cash-on-delivery orders           (from `orders`, nothing is typed in)
 *   handed over      = the handovers the admin / finance recorded                        (`cashHandovers`, written by Foodio staff only)
 *   cash in hand     = collected - handed over                                           (what the rider still owes Foodio)
 *
 * Handovers are paid by cash at the office or by mobile money; each one has a method, reference and who received it.
 * A handover can not be edited; only the admin can delete a wrong one.
 */
import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, where, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';

export const HANDOVER_METHODS = ['Cash at office', 'bKash', 'Nagad', 'Rocket', 'Bank transfer', 'Other'] as const;
export type HandoverMethod = (typeof HANDOVER_METHODS)[number];

export interface CashHandover {
  id: string;
  riderId: string; // RIDER-101
  riderUid: string; // Firebase uid of the rider account (the rider can read his own)
  riderName: string;
  amount: number;
  method: HandoverMethod;
  reference?: string;
  note?: string;
  receivedBy: string; // staff member who took the money
  createdAt: number;
}

/** One cash-on-delivery order the rider collected the money for */
export interface CashLine {
  orderId: string;
  orderNumber: string;
  at: number; // when the order was placed (ms), for "oldest cash"
  amount: number;
}

export interface RiderCash {
  riderId: string;
  trips: number;
  collected: number;
  handedOver: number;
  inHand: number;
  /** when the oldest not-yet-handed-over cash was collected (ms); undefined when nothing is owed */
  oldestAt?: number;
}

export function subscribeAllHandovers(onData: (rows: CashHandover[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'cashHandovers'),
    snap => onData(snap.docs.map(d => ({ ...(d.data() as any), id: d.id }) as CashHandover).sort((a, b) => b.createdAt - a.createdAt)),
    err => console.warn('Cash handovers listener failed:', err)
  );
}

export function subscribeOwnHandovers(riderUid: string, onData: (rows: CashHandover[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'cashHandovers'), where('riderUid', '==', riderUid)),
    snap => onData(snap.docs.map(d => ({ ...(d.data() as any), id: d.id }) as CashHandover).sort((a, b) => b.createdAt - a.createdAt)),
    err => console.warn('Own cash handovers listener failed:', err)
  );
}

export async function recordHandover(h: Omit<CashHandover, 'id' | 'createdAt'>): Promise<void> {
  const data: Record<string, any> = { ...h, amount: Math.round(h.amount), createdAt: Date.now() };
  Object.keys(data).forEach(k => (data[k] === undefined || data[k] === '') && delete data[k]);
  await addDoc(collection(db, 'cashHandovers'), data);
}

export const deleteHandover = (id: string) => deleteDoc(doc(db, 'cashHandovers', id));

/** Is this raw order document a delivered cash-on-delivery order? */
export function isCollectedCod(d: any): boolean {
  const delivered = d.restaurantStatus === 'completed' || d.deliveryStatus === 'DELIVERED' || d.status === 'DELIVERED';
  const cancelled = d.restaurantStatus === 'cancelled' || d.status === 'CANCELLED';
  return delivered && !cancelled && String(d.paymentMethod || 'cod').toLowerCase() === 'cod' && !!d.riderId;
}

/**
 * Cash position of ONE rider. Handovers are matched to the oldest orders first (first in, first out), so
 * `oldestAt` is the date of the oldest cash the rider still holds.
 */
export function computeRiderCash(riderId: string, lines: CashLine[], handovers: CashHandover[]): RiderCash {
  const mine = handovers.filter(h => h.riderId === riderId);
  const handedOver = mine.reduce((s, h) => s + h.amount, 0);
  const sorted = [...lines].sort((a, b) => a.at - b.at);
  const collected = sorted.reduce((s, l) => s + l.amount, 0);
  let left = handedOver;
  let oldestAt: number | undefined;
  for (const l of sorted) {
    if (left >= l.amount) {
      left -= l.amount;
    } else {
      oldestAt = l.at;
      break;
    }
  }
  const inHand = Math.max(0, collected - handedOver);
  return { riderId, trips: sorted.length, collected, handedOver, inHand, oldestAt: inHand > 0 ? oldestAt : undefined };
}

/** Rider app: the rider's own cash position (live). */
export function useOwnCash(riderId: string | undefined, riderUid: string | undefined) {
  const [lines, setLines] = useState<CashLine[]>([]);
  const [handovers, setHandovers] = useState<CashHandover[]>([]);

  useEffect(() => {
    if (!riderId) return;
    return onSnapshot(
      query(collection(db, 'orders'), where('riderId', '==', riderId)),
      snap =>
        setLines(
          snap.docs
            .map(d => d.data() as any)
            .filter(isCollectedCod)
            .map(o => ({ orderId: o.id, orderNumber: o.orderNumber || o.id, at: Number(o.createdAtMs) || 0, amount: Number(o.total) || 0 }))
        ),
      err => console.warn('Own cash orders listener failed:', err)
    );
  }, [riderId]);

  useEffect(() => {
    if (!riderUid) return;
    return subscribeOwnHandovers(riderUid, setHandovers);
  }, [riderUid]);

  const cash = useMemo(() => (riderId ? computeRiderCash(riderId, lines, handovers) : null), [riderId, lines, handovers]);
  return { cash, handovers };
}
