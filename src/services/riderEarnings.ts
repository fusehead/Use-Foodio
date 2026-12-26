/**
 * Rider earnings (Firestore). Payout requests live in services/payouts.ts.
 *
 *  riderEarnings/{orderId}  one document per delivered order (doc id = order id, so an order can never be
 *                           credited twice). Created by the rider app when the delivery is completed.
 *                           Cannot be edited afterwards (admin can delete).
 *
 * Nothing here is demo data: a new rider starts at ৳0 and every number comes from these collections.
 */
import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import type { RiderEarningRecord } from '../types';

export const RIDER_EARNINGS_COLLECTION = 'riderEarnings';

export interface DayStat {
  day: string;
  trips: number;
  earnings: number;
  hoursOnline: number;
}

type EarningDoc = Omit<RiderEarningRecord, 'id'> & { riderUid: string; riderId: string; createdAt: number };

const PENDING_KEY = 'foodio_rider_earnings_pending';

/** YYYY-MM-DD in the rider's own (local) timezone, so "today" is correct in Bangladesh. */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

function readPending(): any[] {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writePending(list: any[]) {
  try {
    if (list.length) localStorage.setItem(PENDING_KEY, JSON.stringify(list));
    else localStorage.removeItem(PENDING_KEY);
  } catch {}
}

const isDenied = (e: any) => e?.code === 'permission-denied';

/**
 * Credit the rider for a delivered order. If the network is down the record is kept on the device and
 * retried by flushPendingEarnings() the next time the rider portal opens, so a finished trip is never lost.
 */
export async function recordRiderEarning(
  riderUid: string,
  riderId: string,
  rec: Omit<RiderEarningRecord, 'id'>
): Promise<void> {
  const payload: EarningDoc = { ...rec, riderUid, riderId, createdAt: Date.now() };
  try {
    await setDoc(doc(db, RIDER_EARNINGS_COLLECTION, rec.orderId), payload);
  } catch (e) {
    if (isDenied(e)) {
      // Already credited (documents can't be overwritten) or not this rider's order: nothing to retry.
      console.warn('Earning not saved (permission denied):', rec.orderId);
      return;
    }
    console.warn('Could not save earning, will retry later:', e);
    const list = readPending().filter((p: any) => p.orderId !== rec.orderId);
    writePending([...list, payload]);
  }
}

/** Retry earnings that could not be saved earlier (offline). */
export async function flushPendingEarnings(riderUid: string): Promise<void> {
  const list = readPending() as EarningDoc[];
  if (!list.length) return;
  const keep: EarningDoc[] = [];
  for (const p of list) {
    if (p.riderUid !== riderUid) {
      keep.push(p);
      continue;
    }
    try {
      await setDoc(doc(db, RIDER_EARNINGS_COLLECTION, p.orderId), p);
    } catch (e) {
      if (!isDenied(e)) keep.push(p);
    }
  }
  writePending(keep);
}

// ---------------------------------------------------------------------------
// Live reads (this rider only)
// ---------------------------------------------------------------------------

export function subscribeRiderEarnings(
  riderUid: string,
  onData: (records: RiderEarningRecord[]) => void
): Unsubscribe {
  try {
    const q = query(collection(db, RIDER_EARNINGS_COLLECTION), where('riderUid', '==', riderUid));
    return onSnapshot(
      q,
      snap => {
        const rows = snap.docs
          .map(d => ({ ...(d.data() as any), id: d.id }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)) as RiderEarningRecord[];
        onData(rows);
      },
      err => console.warn('Rider earnings listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start rider earnings listener:', e);
    return () => {};
  }
}

/** Admin: every rider's earning records (used to check a payout request against what the rider really earned). */
export function subscribeAllRiderEarnings(onData: (records: (RiderEarningRecord & { riderId: string; riderUid: string })[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, RIDER_EARNINGS_COLLECTION),
      snap => onData(snap.docs.map(d => ({ ...(d.data() as any), id: d.id }))),
      err => console.warn('Rider earnings (admin) listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start admin rider earnings listener:', e);
    return () => {};
  }
}

// ---------------------------------------------------------------------------
// Derived numbers (pure helpers)
// ---------------------------------------------------------------------------

/** Last 7 days ending today (today is the last item). Computed from real earning records. */
export function buildWeeklyStats(records: RiderEarningRecord[]): DayStat[] {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const out: DayStat[] = [];
  const byDate = new Map<string, { trips: number; earnings: number }>();
  for (const r of records) {
    const cur = byDate.get(r.date) || { trips: 0, earnings: 0 };
    cur.trips += 1;
    cur.earnings += Number(r.total) || 0;
    byDate.set(r.date, cur);
  }
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const s = byDate.get(localDateKey(d));
    out.push({ day: names[d.getDay()], trips: s?.trips || 0, earnings: s?.earnings || 0, hoursOnline: 0 });
  }
  return out;
}

/**
 * What riders were REALLY paid for each delivered order (orderId -> taka), live. Admin screens use this for "rider pay":
 * riders get a fixed amount per delivery, which is not the delivery fee the customer paid.
 */
export function useRiderPayByOrder(): Record<string, number> {
  const [map, setMap] = useState<Record<string, number>>({});
  useEffect(
    () =>
      subscribeAllRiderEarnings(recs => {
        const m: Record<string, number> = {};
        (recs as any[]).forEach(r => {
          const id = r.orderId || r.id;
          if (id) m[id] = (m[id] || 0) + (Number(r.total) || 0);
        });
        setMap(m);
      }),
    []
  );
  return map;
}
