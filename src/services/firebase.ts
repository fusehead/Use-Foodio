import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  collection,
  doc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Restaurant, OrderDetails } from '../types';
import { AdminOrder } from '../types/admin';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// CRITICAL: Must use firestoreDatabaseId
// ignoreUndefinedProperties: cart items may carry undefined fields (Firestore rejects those otherwise)
// experimentalForceLongPolling: many mobile networks / WebViews / proxies break Firestore's streaming
// (WebChannel) connection, so restaurants never loaded. Plain long-polling works everywhere.
export const db = initializeFirestore(
  app,
  { ignoreUndefinedProperties: true, experimentalForceLongPolling: true },
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)'
);
export const auth = getAuth(app);

// Error Handling conforming to Firebase Integration Skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Warning/Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection on startup as mandated by Skill
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is currently offline.');
    }
    return false;
  }
}
testConnection();

// Collection constants
export const RESTAURANTS_COLLECTION = 'restaurants';
export const ORDERS_COLLECTION = 'orders';

/**
 * Real-time listener for Restaurants
 */
export function subscribeToRestaurants(
  onData: (restaurants: Restaurant[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  try {
    const colRef = collection(db, RESTAURANTS_COLLECTION);
    return onSnapshot(
      colRef,
      snapshot => {
        const list: Restaurant[] = [];
        snapshot.forEach(docSnap => {
          list.push(docSnap.data() as Restaurant);
        });
        onData(list);
      },
      error => {
        console.warn('Failed to listen to restaurants in Firestore:', error);
        if (onError) onError(error);
      }
    );
  } catch (e) {
    console.warn('Error setting up restaurants listener:', e);
    return () => {};
  }
}

/**
 * Fetch all restaurants once and THROW on failure (so callers can tell "failed" from "empty").
 */
export async function fetchRestaurantsOrThrow(): Promise<Restaurant[]> {
  const snapshot = await getDocs(collection(db, RESTAURANTS_COLLECTION));
  const list: Restaurant[] = [];
  snapshot.forEach(docSnap => {
    list.push(docSnap.data() as Restaurant);
  });
  return list;
}

// ---- REST fallback -------------------------------------------------------------------------------
// Some phones / browsers / networks block or break the Firestore SDK connection (streaming, WebChannel,
// old WebViews...). A plain HTTPS request works almost everywhere, so it is used as a second way to
// read the restaurants. READ ONLY: this never writes anything to the database.
function fromRestValue(v: any): any {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('referenceValue' in v) return v.referenceValue;
  if ('geoPointValue' in v) return { lat: v.geoPointValue.latitude, lng: v.geoPointValue.longitude };
  if ('bytesValue' in v) return v.bytesValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromRestValue);
  if ('mapValue' in v) {
    const out: Record<string, any> = {};
    const f = v.mapValue.fields || {};
    Object.keys(f).forEach(k => (out[k] = fromRestValue(f[k])));
    return out;
  }
  return null;
}

export async function fetchRestaurantsViaRest(timeoutMs = 15000): Promise<Restaurant[]> {
  const cfg = firebaseConfig as { projectId: string; apiKey: string; firestoreDatabaseId?: string };
  const dbId = cfg.firestoreDatabaseId || '(default)';
  const base = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${encodeURIComponent(dbId)}/documents/${RESTAURANTS_COLLECTION}`;
  const list: Restaurant[] = [];
  let pageToken = '';
  for (let page = 0; page < 20; page++) {
    const url = `${base}?pageSize=300&key=${encodeURIComponent(cfg.apiKey)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => ctrl?.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(url, { signal: ctrl?.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error(`REST ${res.status}`);
    const json = await res.json();
    (json.documents || []).forEach((d: any) => {
      const fields = d.fields || {};
      const obj: Record<string, any> = {};
      Object.keys(fields).forEach(k => (obj[k] = fromRestValue(fields[k])));
      list.push(obj as Restaurant);
    });
    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }
  return list;
}

/**
 * Fetch all restaurants once
 */
export async function getRestaurantsFromFirestore(): Promise<Restaurant[]> {
  try {
    const colRef = collection(db, RESTAURANTS_COLLECTION);
    const snapshot = await getDocs(colRef);
    const list: Restaurant[] = [];
    snapshot.forEach(docSnap => {
      list.push(docSnap.data() as Restaurant);
    });
    return list;
  } catch (error) {
    console.warn('Failed to fetch restaurants from Firestore, falling back to local cache:', error);
    return [];
  }
}

/**
 * Persist restaurant to Firestore
 */
export async function saveRestaurantToFirestore(restaurant: Restaurant): Promise<void> {
  try {
    const docRef = doc(db, RESTAURANTS_COLLECTION, restaurant.id);
    await setDoc(docRef, restaurant, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${RESTAURANTS_COLLECTION}/${restaurant.id}`);
  }
}

/**
 * Change only some fields of a restaurant (e.g. open / closed) so a stale copy of the rest of the record
 * (menu, prices ...) from this browser never overwrites what another device saved. If the restaurant is not in
 * the cloud yet, the full record is saved instead.
 */
export async function patchRestaurantInFirestore(
  restaurantId: string,
  patch: Record<string, any>,
  fullRecord: Restaurant
): Promise<void> {
  const docRef = doc(db, RESTAURANTS_COLLECTION, restaurantId);
  try {
    await updateDoc(docRef, patch);
  } catch (error: any) {
    if (error?.code === 'not-found') {
      await setDoc(docRef, fullRecord, { merge: true });
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, `${RESTAURANTS_COLLECTION}/${restaurantId}`);
  }
}

/**
 * Delete restaurant from Firestore
 */
export async function deleteRestaurantFromFirestore(restaurantId: string): Promise<void> {
  try {
    const docRef = doc(db, RESTAURANTS_COLLECTION, restaurantId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${RESTAURANTS_COLLECTION}/${restaurantId}`);
  }
}

/**
 * Persist order to Firestore
 */
export async function saveOrderToFirestore(order: any): Promise<void> {
  try {
    const orderId = order.id || order.orderId;
    // The customer's phone number is NOT saved on the order (the restaurant can read the order document).
    // It goes into the private document orders/{id}/private/contact, written in the same batch.
    const { phone: topPhone, ...rest } = order;
    const addr = rest.deliveryAddress && typeof rest.deliveryAddress === 'object' ? rest.deliveryAddress : null;
    const phone = String(topPhone || addr?.phone || '');
    let publicOrder = rest;
    if (addr) {
      const { phone: _drop, ...addrWithoutPhone } = addr;
      publicOrder = { ...rest, deliveryAddress: addrWithoutPhone };
    }
    const batch = writeBatch(db);
    batch.set(doc(db, ORDERS_COLLECTION, orderId), publicOrder, { merge: true });
    if (phone) {
      batch.set(doc(db, ORDERS_COLLECTION, orderId, 'private', 'contact'), {
        phone,
        customerId: order.customerId || '',
        createdAt: Date.now(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COLLECTION}/${order.id || order.orderId}`);
  }
}

/**
 * Real-time listener for Orders (Admin & Partner portals)
 */
export function subscribeToOrders(
  onData: (orders: any[]) => void,
  onError?: (err: any) => void
): Unsubscribe {
  try {
    const colRef = collection(db, ORDERS_COLLECTION);
    return onSnapshot(
      colRef,
      snapshot => {
        const list: any[] = [];
        snapshot.forEach(docSnap => {
          list.push(docSnap.data());
        });
        onData(list);
      },
      error => {
        console.warn('Failed to listen to orders in Firestore:', error);
        if (onError) onError(error);
      }
    );
  } catch (e) {
    console.warn('Error setting up orders listener:', e);
    return () => {};
  }
}

/**
 * Update order status in Firestore
 */
export async function updateOrderStatusInFirestore(
  orderId: string,
  status: string,
  timelineUpdate?: Record<string, string>,
  riderInfo?: any
): Promise<void> {
  try {
    const docRef = doc(db, ORDERS_COLLECTION, orderId);
    const payload: any = { status };
    if (timelineUpdate) payload.timeline = timelineUpdate;
    if (riderInfo) payload.rider = riderInfo;
    // A cancel must reach the restaurant and riders too, or their alarms keep ringing.
    if (status === 'CANCELLED') {
      payload.restaurantStatus = 'cancelled';
      payload.deliveryStatus = 'NONE';
    }
    await setDoc(docRef, payload, { merge: true });
    if (status === 'CANCELLED' || status === 'DELIVERED') {
      // take the job off the riders' list (there is none if the restaurant never accepted)
      await updateDoc(doc(db, 'dispatch', orderId), { open: false, updatedAt: Date.now() }).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COLLECTION}/${orderId}`);
  }
}
