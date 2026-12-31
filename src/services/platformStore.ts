/**
 * Everything the admin panel configures lives in Firestore (never only in the browser):
 *
 *  settings/platform      PUBLIC read, admin write  - customer-facing rules (min order, base delivery fee, max radius, ...)
 *  adminConfig/platform   admin / ops read, admin write - commission, rider pay, security, auto-assign
 *  settings/integrations  PUBLIC read, admin write  - browser map keys (Google Maps / Barikoi) used by customer + rider apps
 *  adminConfig/sms        admin only - SMS gateway token (a secret: never public)
 *  adminConfig/payments   admin only - payment gateway secrets
 *  categories/{id}        public read, ops write
 *  activityLogs/{id}      ops create, ops read
 */
import { useSyncExternalStore } from 'react';
import { collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, limit, setDoc, updateDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';
import type { AdminActivityLog, AdminCategory, AdminPlatformSettings } from '../types/admin';

// ---------------------------------------------------------------------------
// Platform settings (public part + admin-only part)
// ---------------------------------------------------------------------------
export const DEFAULT_PLATFORM: Omit<AdminPlatformSettings, 'general'> = {
  orders: { minimumOrderAmount: 100, maxDeliveryDistanceKm: 12, orderAcceptanceTimeoutMins: 5, allowCustomerCancellationBeforeMins: 3, taxPercentage: 0 },
  delivery: { baseDeliveryFee: 30, perKmFee: 10, riderBasePay: 35, riderPerKmPay: 12, peakHourSurcharge: 10, autoAssignRiders: false, estimatedPrepTimeMins: 20 },
  commission: { defaultRestaurantCommission: 15, promotionalCommission: 10, settlementCycle: 'Sunday-Wednesday' },
  security: { twoFactorAuthRequired: false, sessionTimeoutMins: 120, passwordExpiryDays: 90, maxLoginAttempts: 5 },
};

export interface PublicPlatform {
  minimumOrderAmount: number;
  maxDeliveryDistanceKm: number;
  allowCustomerCancellationBeforeMins: number;
  taxPercentage: number;
  baseDeliveryFee: number;
  perKmFee: number;
  peakHourSurcharge: number;
  estimatedPrepTimeMins: number;
}

const PUBLIC_DEFAULT: PublicPlatform = {
  minimumOrderAmount: DEFAULT_PLATFORM.orders.minimumOrderAmount,
  maxDeliveryDistanceKm: DEFAULT_PLATFORM.orders.maxDeliveryDistanceKm,
  allowCustomerCancellationBeforeMins: DEFAULT_PLATFORM.orders.allowCustomerCancellationBeforeMins,
  taxPercentage: DEFAULT_PLATFORM.orders.taxPercentage,
  baseDeliveryFee: DEFAULT_PLATFORM.delivery.baseDeliveryFee,
  perKmFee: DEFAULT_PLATFORM.delivery.perKmFee,
  peakHourSurcharge: DEFAULT_PLATFORM.delivery.peakHourSurcharge,
  estimatedPrepTimeMins: DEFAULT_PLATFORM.delivery.estimatedPrepTimeMins,
};

const num = (v: unknown, fb: number, min = 0, max = 100000) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;

const PUBLIC_CACHE = 'foodio_platform_public_v1';
let publicNow: PublicPlatform = (() => {
  try {
    const raw = localStorage.getItem(PUBLIC_CACHE);
    if (raw) return { ...PUBLIC_DEFAULT, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return PUBLIC_DEFAULT;
})();
const publicListeners = new Set<() => void>();

function cleanPublic(d: any): PublicPlatform {
  return {
    minimumOrderAmount: num(d?.minimumOrderAmount, PUBLIC_DEFAULT.minimumOrderAmount),
    maxDeliveryDistanceKm: num(d?.maxDeliveryDistanceKm, PUBLIC_DEFAULT.maxDeliveryDistanceKm, 1, 100),
    allowCustomerCancellationBeforeMins: num(d?.allowCustomerCancellationBeforeMins, PUBLIC_DEFAULT.allowCustomerCancellationBeforeMins, 0, 120),
    taxPercentage: num(d?.taxPercentage, PUBLIC_DEFAULT.taxPercentage, 0, 50),
    baseDeliveryFee: num(d?.baseDeliveryFee, PUBLIC_DEFAULT.baseDeliveryFee),
    perKmFee: num(d?.perKmFee, PUBLIC_DEFAULT.perKmFee),
    peakHourSurcharge: num(d?.peakHourSurcharge, PUBLIC_DEFAULT.peakHourSurcharge),
    estimatedPrepTimeMins: num(d?.estimatedPrepTimeMins, PUBLIC_DEFAULT.estimatedPrepTimeMins, 1, 240),
  };
}

let publicStarted = false;
function startPublicSync() {
  if (publicStarted) return;
  publicStarted = true;
  try {
    onSnapshot(
      doc(db, 'settings', 'platform'),
      snap => {
        if (!snap.exists()) return;
        publicNow = cleanPublic(snap.data());
        try {
          localStorage.setItem(PUBLIC_CACHE, JSON.stringify(publicNow));
        } catch {
          /* ignore */
        }
        publicListeners.forEach(l => l());
      },
      err => console.warn('Platform settings listener failed:', err)
    );
  } catch (e) {
    console.warn('Could not start platform settings sync:', e);
  }
}
startPublicSync();

const subPublic = (cb: () => void) => {
  publicListeners.add(cb);
  return () => { publicListeners.delete(cb); };
};
/** Customer-facing platform rules (live from Firestore). */
export const usePlatformPublic = (): PublicPlatform => useSyncExternalStore(subPublic, () => publicNow, () => PUBLIC_DEFAULT);
/** Non-hook read (services / event handlers). */
export const getPlatformPublic = (): PublicPlatform => publicNow;

/** Admin: live full settings (public part + admin-only part). */
export function subscribePlatformSettings(onData: (s: Omit<AdminPlatformSettings, 'general'>) => void): Unsubscribe {
  let pub: any = null;
  let adm: any = null;
  const push = () => {
    const p = cleanPublic(pub || publicNow);
    onData({
      orders: {
        minimumOrderAmount: p.minimumOrderAmount,
        maxDeliveryDistanceKm: p.maxDeliveryDistanceKm,
        allowCustomerCancellationBeforeMins: p.allowCustomerCancellationBeforeMins,
        taxPercentage: p.taxPercentage,
        orderAcceptanceTimeoutMins: num(adm?.orders?.orderAcceptanceTimeoutMins, DEFAULT_PLATFORM.orders.orderAcceptanceTimeoutMins, 1, 120),
      },
      delivery: {
        baseDeliveryFee: p.baseDeliveryFee,
        perKmFee: p.perKmFee,
        peakHourSurcharge: p.peakHourSurcharge,
        estimatedPrepTimeMins: p.estimatedPrepTimeMins,
        riderBasePay: num(adm?.delivery?.riderBasePay, DEFAULT_PLATFORM.delivery.riderBasePay),
        riderPerKmPay: num(adm?.delivery?.riderPerKmPay, DEFAULT_PLATFORM.delivery.riderPerKmPay),
        autoAssignRiders: adm?.delivery?.autoAssignRiders === true,
      },
      commission: {
        defaultRestaurantCommission: num(adm?.commission?.defaultRestaurantCommission, DEFAULT_PLATFORM.commission.defaultRestaurantCommission, 0, 99),
        promotionalCommission: num(adm?.commission?.promotionalCommission, DEFAULT_PLATFORM.commission.promotionalCommission, 0, 99),
        settlementCycle: ['Sunday-Wednesday', 'Weekly-Monday', 'Monthly'].includes(adm?.commission?.settlementCycle)
          ? adm.commission.settlementCycle
          : DEFAULT_PLATFORM.commission.settlementCycle,
      },
      security: {
        twoFactorAuthRequired: adm?.security?.twoFactorAuthRequired === true,
        sessionTimeoutMins: num(adm?.security?.sessionTimeoutMins, DEFAULT_PLATFORM.security.sessionTimeoutMins, 5, 1440),
        passwordExpiryDays: num(adm?.security?.passwordExpiryDays, DEFAULT_PLATFORM.security.passwordExpiryDays, 1, 365),
        maxLoginAttempts: num(adm?.security?.maxLoginAttempts, DEFAULT_PLATFORM.security.maxLoginAttempts, 1, 20),
      },
    });
  };
  const u1 = onSnapshot(doc(db, 'settings', 'platform'), s => { pub = s.exists() ? s.data() : null; push(); }, e => console.warn('settings/platform:', e));
  const u2 = onSnapshot(doc(db, 'adminConfig', 'platform'), s => { adm = s.exists() ? s.data() : null; push(); }, e => console.warn('adminConfig/platform:', e));
  return () => { u1(); u2(); };
}

/** Admin: save everything to Firestore (two documents). Throws if the write is refused. */
export async function savePlatformSettings(s: AdminPlatformSettings): Promise<void> {
  const now = Date.now();
  const p = cleanPublic({ ...s.orders, ...s.delivery });
  await setDoc(doc(db, 'settings', 'platform'), { ...p, updatedAt: now });
  await setDoc(doc(db, 'adminConfig', 'platform'), {
    orders: { orderAcceptanceTimeoutMins: num(s.orders.orderAcceptanceTimeoutMins, 5, 1, 120) },
    delivery: {
      riderBasePay: num(s.delivery.riderBasePay, 35),
      riderPerKmPay: num(s.delivery.riderPerKmPay, 12),
      autoAssignRiders: !!s.delivery.autoAssignRiders,
    },
    commission: {
      defaultRestaurantCommission: num(s.commission.defaultRestaurantCommission, 15, 0, 99),
      promotionalCommission: num(s.commission.promotionalCommission, 10, 0, 99),
      settlementCycle: s.commission.settlementCycle,
    },
    security: {
      twoFactorAuthRequired: !!s.security.twoFactorAuthRequired,
      sessionTimeoutMins: num(s.security.sessionTimeoutMins, 120, 5, 1440),
      passwordExpiryDays: num(s.security.passwordExpiryDays, 90, 1, 365),
      maxLoginAttempts: num(s.security.maxLoginAttempts, 5, 1, 20),
    },
    updatedAt: now,
  });
}

// ---------------------------------------------------------------------------
// Integrations: browser map keys (public) + SMS / payment secrets (admin only)
// ---------------------------------------------------------------------------
export interface PublicIntegrations {
  googleMapsApiKey: string;
  barikoiApiKey: string;
}
let integ: PublicIntegrations = { googleMapsApiKey: '', barikoiApiKey: '' };
const integListeners = new Set<() => void>();
let integStarted = false;
function startIntegrationsSync() {
  if (integStarted) return;
  integStarted = true;
  try {
    onSnapshot(
      doc(db, 'settings', 'integrations'),
      snap => {
        const d: any = snap.exists() ? snap.data() : {};
        integ = {
          googleMapsApiKey: typeof d.googleMapsApiKey === 'string' ? d.googleMapsApiKey : '',
          barikoiApiKey: typeof d.barikoiApiKey === 'string' ? d.barikoiApiKey : '',
        };
        integListeners.forEach(l => l());
        window.dispatchEvent(new CustomEvent('foodio_maps_key_updated'));
      },
      err => console.warn('Integrations listener failed:', err)
    );
  } catch (e) {
    console.warn('Could not start integrations sync:', e);
  }
}
startIntegrationsSync();

/** Synchronous read of the key stored in Firestore (empty until loaded / when none is saved). */
export const getCloudMapKeys = (): PublicIntegrations => integ;

export async function saveCloudMapKey(field: keyof PublicIntegrations, value: string): Promise<void> {
  const clean = (value || '').trim();
  await setDoc(doc(db, 'settings', 'integrations'), { [field]: clean, updatedAt: Date.now() }, { merge: true });
  integ = { ...integ, [field]: clean };
  integListeners.forEach(l => l());
}

export function useCloudMapKeys(): PublicIntegrations {
  return useSyncExternalStore(
    cb => { integListeners.add(cb); return () => { integListeners.delete(cb); }; },
    () => integ,
    () => integ
  );
}

type SecretId = 'sms' | 'payments' | 'media';
const secretCache: Partial<Record<SecretId, any>> = {};
const secretListeners = new Set<() => void>();
/** Admin only: start loading the secrets once signed in. */
export function subscribeAdminSecrets(): Unsubscribe {
  const unsubs = (['sms', 'payments', 'media'] as SecretId[]).map(id =>
    onSnapshot(
      doc(db, 'adminConfig', id),
      snap => {
        secretCache[id] = snap.exists() ? snap.data() : undefined;
        secretListeners.forEach(l => l());
      },
      err => console.warn(`adminConfig/${id}:`, err)
    )
  );
  return () => unsubs.forEach(u => u());
}
export const getSecret = <T,>(id: SecretId): T | undefined => secretCache[id] as T | undefined;
export async function saveSecret(id: SecretId, value: object): Promise<void> {
  await setDoc(doc(db, 'adminConfig', id), { ...value, updatedAt: Date.now() });
  secretCache[id] = value;
  secretListeners.forEach(l => l());
}
export const onSecretsChange = (cb: () => void) => {
  secretListeners.add(cb);
  return () => { secretListeners.delete(cb); };
};

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export function subscribeCategories(onData: (rows: AdminCategory[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'categories'),
    snap => onData(snap.docs.map(d => ({ ...(d.data() as any), id: d.id } as AdminCategory)).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))),
    err => console.warn('Categories listener failed:', err)
  );
}
export const saveCategory = (c: AdminCategory) => setDoc(doc(db, 'categories', c.id), { ...c, updatedAt: Date.now() });
export const removeCategory = (id: string) => deleteDoc(doc(db, 'categories', id));

// ---------------------------------------------------------------------------
// Activity log
// ---------------------------------------------------------------------------
export function subscribeActivityLogs(onData: (rows: AdminActivityLog[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'activityLogs'), orderBy('at', 'desc'), limit(500)),
    snap =>
      onData(
        snap.docs.map(d => {
          const x: any = d.data();
          return { ...x, id: d.id, timestamp: x.at ? new Date(x.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '' } as AdminActivityLog;
        })
      ),
    err => console.warn('Activity log listener failed:', err)
  );
}
export const writeActivityLog = (l: Omit<AdminActivityLog, 'id' | 'timestamp' | 'ipAddress'>) => {
  const id = `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return setDoc(doc(db, 'activityLogs', id), { ...l, at: Date.now() });
};

export async function seedCategoriesOnce(defaults: AdminCategory[]): Promise<void> {
  const metaRef = doc(db, 'settings', 'categoriesMeta');
  const meta = await getDoc(metaRef);
  if (meta.exists()) return;
  await Promise.all(defaults.map(c => saveCategory(c)));
  await setDoc(metaRef, { seeded: true, at: Date.now() });
}

// ---------------------------------------------------------------------------
// Offers (admin list = the live `offers` collection customers use)
// ---------------------------------------------------------------------------
import type { AdminOffer, AdminPlatformNotification } from '../types/admin';

export function subscribeAdminOffers(onData: (rows: AdminOffer[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'offers'),
    snap =>
      onData(
        snap.docs
          .map(d => ({ ...(d.data() as any), _id: d.id }))
          .filter(x => !String(x._id).startsWith('DASH-')) // hidden codes stay visible to the admin
          .map(
            x =>
              ({
                id: x._id,
                title: x.title || x._id,
                code: x.code || x._id,
                discountType: x.discountType,
                discountAmount: Number(x.discountAmount) || 0,
                minOrder: Number(x.minOrder) || 0,
                maxDiscount: x.maxDiscount,
                restaurantId: x.restaurantId,
                restaurantName: x.restaurantName,
                startDate: x.startDate,
                endDate: x.endDate,
                usageCount: 0,
                usageLimit: Number(x.usageLimit) || 0,
                status: x.status,
                listed: x.listed !== false,
              }) as AdminOffer
          )
          .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))
      ),
    err => console.warn('Offers listener failed:', err)
  );
}

// ---------------------------------------------------------------------------
// Notification history = the push queue (pushBroadcasts)
// ---------------------------------------------------------------------------
export function subscribePushHistory(onData: (rows: AdminPlatformNotification[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'pushBroadcasts'), orderBy('createdAt', 'desc'), limit(200)),
    snap =>
      onData(
        snap.docs.map(d => {
          const x: any = d.data();
          const one = x.audience === 'one';
          const who = x.app === 'customer' ? 'Customer' : x.app === 'restaurant' ? 'Restaurant' : 'Rider';
          const recipientType = one
            ? (`Specific ${who}` as AdminPlatformNotification['recipientType'])
            : x.app === 'customer' ? 'All Customers' : x.app === 'restaurant' ? 'Restaurants' : 'Riders';
          const later = typeof x.sendAt === 'number' && x.sendAt - (x.createdAt || 0) > 60_000;
          const fmt = (ms: number) => new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
          const sent = x.status === 'sent';
          return {
            id: d.id,
            title: x.title || '',
            message: x.message || '',
            recipientType,
            recipientId: x.targetId,
            recipientName: x.targetName,
            link: x.link,
            type: x.type || 'announcement',
            scheduledFor: later ? fmt(x.sendAt) : 'Immediate',
            sentAt: sent && x.createdAt ? fmt(x.sendAt || x.createdAt) : undefined,
            status: sent ? 'Sent' : x.status === 'failed' ? 'Cancelled' : 'Scheduled',
          } as AdminPlatformNotification;
        })
      ),
    err => console.warn('Push history listener failed:', err)
  );
}

// ---------------------------------------------------------------------------
// Refund record on an order (money handed back to the customer)
// ---------------------------------------------------------------------------
export const writeOrderRefund = (orderId: string, data: Record<string, any>) => updateDoc(doc(db, 'orders', orderId), data);
