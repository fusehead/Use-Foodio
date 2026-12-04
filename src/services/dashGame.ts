/**
 * Weekly "10-second Dash" game.
 *
 * Rules of the game (all stored in Firestore, controlled from Admin -> Offers & Promos):
 *  - Every customer can play ONCE per week (week = Monday 00:00 to Sunday 23:59, Bangladesh time).
 *    A loss also uses up that week's play; the customer can try again next week.
 *  - At most `weeklyPlayerLimit` customers (default 100) can play in one week. After that the game is "full" until Monday.
 *  - The prize is a personal promo code (DASH-XXXXXX) worth what the admin set in `settings/dashGame`.
 *
 * Collections
 *  settings/dashGame        admin settings (enabled, discount, min order, weekly limit, valid days)
 *  dashPlays/{uid}_{week}   one doc per customer per week (CREATE once = the "one play per week" guard)
 *  dashStats/{week}         { players } counter, moved +1 only together with creating the play doc (enforces the limit)
 *  dashRewards/{CODE}       the won promo code (owner = uid). promos.findPromo() reads it, so checkout, the one-use-per-
 *                           customer claim (promoUsage) and the discount maths are EXACTLY the ones every other promo uses.
 */
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { PromoDef, PromoType } from './promos';

export const DASH_SETTINGS_PATH = ['settings', 'dashGame'] as const;
export const DASH_PLAYS = 'dashPlays';
export const DASH_STATS = 'dashStats';
export const DASH_REWARDS = 'dashRewards';
export const DASH_CODE_PREFIX = 'DASH-';
export const OPEN_DASH_EVENT = 'foodio_open_dash';

/** The game itself (the Firestore rules check the same 10 s / 5 taps window). */
export const DASH_TAPS = 5;
export const DASH_SECONDS = 10;

export interface DashSettings {
  enabled: boolean;
  discountType: PromoType;
  discountAmount: number; // % or ৳ (ignored for Free Delivery)
  maxDiscount: number; // ৳ cap for Percentage, 0 = no cap
  minOrder: number; // ৳
  weeklyPlayerLimit: number; // players per week
  rewardValidDays: number; // days the won code stays valid
  updatedAt?: number;
}

export const DEFAULT_DASH_SETTINGS: DashSettings = {
  enabled: false,
  discountType: 'Percentage',
  discountAmount: 10,
  maxDiscount: 50,
  minOrder: 200,
  weeklyPlayerLimit: 100,
  rewardValidDays: 7,
};

export interface DashReward {
  code: string;
  uid: string;
  weekIndex: number;
  discountType: PromoType;
  discountAmount: number;
  maxDiscount: number;
  minOrder: number;
  expiresAt: number;
  createdAt: number;
}

// ------------------------------------------------------------------ weeks
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
/** Weeks start on Monday 00:00 Bangladesh time (UTC+6). 1970-01-01 was a Thursday, so shift 4 days back. */
const BD_OFFSET = 6 * HOUR;
const EPOCH_TO_MONDAY = 4 * DAY;

/** Same formula as `dashWeek()` in firestore.rules. */
export const weekIndexOf = (ms: number): number => Math.floor((ms + BD_OFFSET - EPOCH_TO_MONDAY) / WEEK);
/** First millisecond of that week. */
export const weekStartMs = (week: number): number => week * WEEK + EPOCH_TO_MONDAY - BD_OFFSET;

const ymd = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** "Monday, 7 Dec" style text for when the next game opens. */
export function nextGameLabel(week: number): string {
  const d = new Date(weekStartMs(week + 1));
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
}

// -------------------------------------------------------------- settings
export async function loadDashSettings(): Promise<DashSettings> {
  try {
    const snap = await getDoc(doc(db, ...DASH_SETTINGS_PATH));
    if (!snap.exists()) return { ...DEFAULT_DASH_SETTINGS };
    return { ...DEFAULT_DASH_SETTINGS, ...(snap.data() as Partial<DashSettings>) };
  } catch (e) {
    console.warn('Could not read Dash game settings:', e);
    return { ...DEFAULT_DASH_SETTINGS };
  }
}

/** Admin only (Firestore rules). */
export async function saveDashSettings(s: DashSettings): Promise<void> {
  const clean: DashSettings = {
    enabled: !!s.enabled,
    discountType: s.discountType,
    discountAmount: Math.max(0, Number(s.discountAmount) || 0),
    maxDiscount: Math.max(0, Number(s.maxDiscount) || 0),
    minOrder: Math.max(0, Number(s.minOrder) || 0),
    weeklyPlayerLimit: Math.max(1, Math.floor(Number(s.weeklyPlayerLimit) || 100)),
    rewardValidDays: Math.max(1, Math.min(60, Math.floor(Number(s.rewardValidDays) || 7))),
    updatedAt: Date.now(),
  };
  await setDoc(doc(db, ...DASH_SETTINGS_PATH), clean);
}

/** "10% OFF (up to ৳50)", "৳100 OFF", "Free delivery". */
export function describePrize(s: Pick<DashSettings, 'discountType' | 'discountAmount' | 'maxDiscount'>): string {
  if (s.discountType === 'Free Delivery') return 'Free delivery';
  if (s.discountType === 'Fixed Amount') return `৳${s.discountAmount} OFF`;
  return `${s.discountAmount}% OFF${s.maxDiscount > 0 ? ` (up to ৳${s.maxDiscount})` : ''}`;
}

// ----------------------------------------------------------------- state
export type DashState =
  | { kind: 'off' }
  | { kind: 'full'; weekIndex: number; settings: DashSettings }
  | { kind: 'played'; weekIndex: number; settings: DashSettings }
  | { kind: 'available'; weekIndex: number; settings: DashSettings; spotsLeft: number };

/** What should this customer see right now? (settings, this week's play and the weekly counter are read in parallel) */
export async function getDashState(uid: string): Promise<DashState> {
  const weekIndex = weekIndexOf(Date.now());
  const [settings, play, stats] = await Promise.all([
    loadDashSettings(),
    getDoc(doc(db, DASH_PLAYS, `${uid}_${weekIndex}`)).catch(() => null),
    getDoc(doc(db, DASH_STATS, String(weekIndex))).catch(() => null),
  ]);
  if (!settings.enabled) return { kind: 'off' };
  if (!play || !stats) return { kind: 'off' }; // could not read (offline / rules): do not show the game
  if (play.exists()) return { kind: 'played', weekIndex, settings };
  const players = stats.exists() ? Number((stats.data() as any).players) || 0 : 0;
  const spotsLeft = settings.weeklyPlayerLimit - players;
  if (spotsLeft <= 0) return { kind: 'full', weekIndex, settings };
  return { kind: 'available', weekIndex, settings, spotsLeft };
}

let stateCache: { uid: string; at: number; p: Promise<DashState> } | null = null;
/** Same as getDashState, but reuses a result younger than 60 s so the popup can be prefetched right after login. */
export function getDashStateCached(uid: string, force = false): Promise<DashState> {
  if (!force && stateCache && stateCache.uid === uid && Date.now() - stateCache.at < 60_000) return stateCache.p;
  const p = getDashState(uid);
  stateCache = { uid, at: Date.now(), p };
  p.then(st => {
    if (st.kind === 'off' && stateCache && stateCache.p === p) stateCache = null; // do not remember a failed read
  });
  return p;
}
export const invalidateDashState = () => {
  stateCache = null;
};

// ------------------------------------------------------------------ play
/**
 * Use up this week's play (one transaction: play doc + weekly counter). Throws
 * DASH_OFF | DASH_PLAYED | DASH_FULL | DASH_UNAVAILABLE.
 */
export async function startDashPlay(uid: string): Promise<{ weekIndex: number }> {
  const weekIndex = weekIndexOf(Date.now());
  const playRef = doc(db, DASH_PLAYS, `${uid}_${weekIndex}`);
  const statsRef = doc(db, DASH_STATS, String(weekIndex));
  const settingsRef = doc(db, ...DASH_SETTINGS_PATH);
  try {
    await runTransaction(db, async tx => {
      const [settings, play, stats] = await Promise.all([tx.get(settingsRef), tx.get(playRef), tx.get(statsRef)]);
      const s = { ...DEFAULT_DASH_SETTINGS, ...(settings.exists() ? (settings.data() as Partial<DashSettings>) : {}) };
      if (!settings.exists() || !s.enabled) throw new Error('DASH_OFF');
      if (play.exists()) throw new Error('DASH_PLAYED');
      const players = stats.exists() ? Number((stats.data() as any).players) || 0 : 0;
      if (players >= s.weeklyPlayerLimit) throw new Error('DASH_FULL');
      tx.set(playRef, { uid, weekIndex, status: 'playing', startedAt: serverTimestamp() });
      tx.set(statsRef, { weekIndex, players: players + 1, updatedAt: Date.now() });
    });
    invalidateDashState();
    return { weekIndex };
  } catch (e: any) {
    const m = e?.message;
    if (m === 'DASH_OFF' || m === 'DASH_PLAYED' || m === 'DASH_FULL') throw e;
    console.warn('Could not start the Dash game:', e);
    const err: any = new Error('DASH_UNAVAILABLE');
    err.code = e?.code || 'unknown'; // shown in the popup so a failure can be diagnosed from a screenshot
    throw err;
  }
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const newRewardCode = (): string => {
  const bytes = new Uint8Array(6);
  (globalThis.crypto || (window as any).crypto).getRandomValues(bytes);
  return DASH_CODE_PREFIX + Array.from(bytes, b => CODE_CHARS[b % CODE_CHARS.length]).join('');
};

/**
 * Report the result. Lost: just marks the play. Won: marks the play AND creates the reward code in ONE batch
 * (the Firestore rules refuse the code unless the play is being marked won inside the 1.5 s - 30 s window,
 * and the discount equals the admin's current settings).
 * Returns the reward (won) or null (lost).
 */
export async function finishDashPlay(uid: string, weekIndex: number, won: boolean): Promise<DashReward | null> {
  invalidateDashState();
  const playRef = doc(db, DASH_PLAYS, `${uid}_${weekIndex}`);
  if (!won) {
    try {
      await updateDoc(playRef, { status: 'lost', finishedAt: Date.now() });
    } catch (e) {
      console.warn('Could not save the Dash result:', e); // the play is already used up; nothing else to do
    }
    return null;
  }
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const s = await loadDashSettings(); // fresh: the rules compare the reward with the CURRENT settings
    const now = Date.now();
    const reward: DashReward = {
      code: newRewardCode(),
      uid,
      weekIndex,
      discountType: s.discountType,
      discountAmount: s.discountAmount,
      maxDiscount: s.maxDiscount,
      minOrder: s.minOrder,
      expiresAt: now + s.rewardValidDays * DAY,
      createdAt: now,
    };
    try {
      const batch = writeBatch(db);
      batch.update(playRef, { status: 'won', rewardCode: reward.code, finishedAt: now });
      batch.set(doc(db, DASH_REWARDS, reward.code), reward);
      await batch.commit();
      return reward;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

// --------------------------------------------------------------- rewards
export function rewardToPromo(r: DashReward): PromoDef {
  return {
    code: r.code,
    title: 'Weekly Dash reward',
    discountType: r.discountType,
    discountAmount: r.discountAmount,
    minOrder: r.minOrder || 0,
    maxDiscount: r.maxDiscount > 0 ? r.maxDiscount : undefined,
    startDate: ymd(r.createdAt),
    endDate: ymd(r.expiresAt),
    status: 'Active',
    usageLimit: 1,
    listed: false, // personal code: never shown to other customers
  };
}

/** Used by promos.findPromo(): a DASH-code only exists for the customer who won it. */
export async function findDashReward(code: string): Promise<PromoDef | null> {
  if (!code.startsWith(DASH_CODE_PREFIX)) return null;
  try {
    const snap = await getDoc(doc(db, DASH_REWARDS, code));
    if (!snap.exists()) return null;
    const r = snap.data() as DashReward;
    if (!auth.currentUser || r.uid !== auth.currentUser.uid) return null;
    return rewardToPromo(r);
  } catch (e) {
    console.warn('Could not read the Dash reward:', e);
    return null;
  }
}

/** The customer's own reward codes (newest first). Expired ones are filtered by the caller via promoIsLive(). */
export async function getMyDashRewards(uid: string): Promise<DashReward[]> {
  try {
    const snap = await getDocs(query(collection(db, DASH_REWARDS), where('uid', '==', uid)));
    return snap.docs.map(d => d.data() as DashReward).sort((a, b) => b.createdAt - a.createdAt);
  } catch (e) {
    console.warn('Could not list Dash rewards:', e);
    return [];
  }
}

// ----------------------------------------------------------------- admin
export interface DashAdminStats {
  weekIndex: number;
  players: number;
  winners: number;
  redeemedAllTime: number;
}

export async function getDashAdminStats(): Promise<DashAdminStats> {
  const weekIndex = weekIndexOf(Date.now());
  const stats = await getDoc(doc(db, DASH_STATS, String(weekIndex)));
  const players = stats.exists() ? Number((stats.data() as any).players) || 0 : 0;
  const [won, used] = await Promise.all([
    getCountFromServer(query(collection(db, DASH_PLAYS), where('weekIndex', '==', weekIndex), where('status', '==', 'won'))),
    getCountFromServer(
      query(collection(db, 'promoUsage'), where('code', '>=', DASH_CODE_PREFIX), where('code', '<', 'DASH.'))
    ),
  ]);
  return { weekIndex, players, winners: won.data().count, redeemedAllTime: used.data().count };
}
