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
// experimentalAutoDetectLongPolling: keeps realtime working inside the Android WebView (APK)
export const db = initializeFirestore(
  app,
  { ignoreUndefinedProperties: true, experimentalAutoDetectLongPolling: true },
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
    const docRef = doc(db, ORDERS_COLLECTION, order.id || order.orderId);
    await setDoc(docRef, order, { merge: true });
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
    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COLLECTION}/${orderId}`);
  }
}
