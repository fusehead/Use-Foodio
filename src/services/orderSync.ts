/**
 * Foodio realtime order bridge (Firestore)
 *
 * One document per order in `orders/{orderId}`. Three independent status fields
 * so the three apps never overwrite each other's state:
 *
 *   restaurantStatus : new | accepted | preparing | ready | picked_up | completed | cancelled
 *   deliveryStatus   : NONE | REQUESTED | ACCEPTED | HEADING_TO_PICKUP | ARRIVED_AT_RESTAURANT
 *                      | PICKED_UP | HEADING_TO_CUSTOMER | ARRIVED_AT_CUSTOMER | DELIVERED
 *   status           : legacy admin status (PENDING | ASSIGNED | PICKED_UP | DELIVERED | CANCELLED)
 *
 * Flow:  customer places order            -> restaurantStatus=new, deliveryStatus=NONE
 *        restaurant taps Accept            -> restaurantStatus=accepted, deliveryStatus=REQUESTED  (riders get the call)
 *        first rider taps Accept (transaction) -> deliveryStatus=ACCEPTED, rider={...}, status=ASSIGNED
 *        rider advances steps              -> deliveryStatus=..., restaurantStatus=picked_up/completed
 */
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db, ORDERS_COLLECTION } from './firebase';
import type { RestaurantOrder, RiderDelivery, Order } from '../types';
import { coordsForDistrict } from '../data/bangladeshLocations';

// ---------------------------------------------------------------------------
// Approximate coordinates (no geocoding key needed). Replace with real pins later.
// ---------------------------------------------------------------------------

function hashJitter(s: string): { dLat: number; dLng: number } {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const a = ((h & 0xffff) / 0xffff - 0.5) * 0.006;
  const b = (((h >> 16) & 0xffff) / 0xffff - 0.5) * 0.006;
  return { dLat: a, dLng: b };
}

export function coordsForArea(area?: string, salt = ''): { lat: number; lng: number } {
  const a = (area || '').toLowerCase();
  const base = coordsForDistrict(area);
  const j = hashJitter(`${a}|${salt}`);
  return { lat: base.lat + j.dLat, lng: base.lng + j.dLng };
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Rider rate card: ৳40–৳70 by distance. */
export function riderPayForDistance(km: number): number {
  if (km <= 2) return 40;
  if (km <= 4) return 50;
  if (km <= 6) return 60;
  return 70;
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------
type Unsub = Unsubscribe;

export function subscribeRestaurantOrders(
  restaurantId: string,
  onData: (docs: any[]) => void
): Unsub {
  try {
    const q = query(collection(db, ORDERS_COLLECTION), where('restaurantId', '==', restaurantId));
    return onSnapshot(
      q,
      snap => onData(snap.docs.map(d => ({ ...d.data(), id: d.id }))),
      err => console.warn('Restaurant orders listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start restaurant orders listener:', e);
    return () => {};
  }
}

/** Orders the restaurant accepted that no rider has taken yet. */
export function subscribeAvailableDeliveries(onData: (docs: any[]) => void): Unsub {
  try {
    const q = query(collection(db, ORDERS_COLLECTION), where('deliveryStatus', '==', 'REQUESTED'));
    return onSnapshot(
      q,
      snap => onData(snap.docs.map(d => ({ ...d.data(), id: d.id }))),
      err => console.warn('Rider requests listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start rider requests listener:', e);
    return () => {};
  }
}

/** Single order (customer tracking). */
export function subscribeOrderDoc(orderId: string, onData: (d: any | null) => void): Unsub {
  try {
    return onSnapshot(
      doc(db, ORDERS_COLLECTION, orderId),
      snap => onData(snap.exists() ? { ...snap.data(), id: snap.id } : null),
      err => console.warn('Order listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start order listener:', e);
    return () => {};
  }
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------
const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export async function pushRestaurantStatus(
  orderId: string,
  restaurantStatus: string,
  extra: Record<string, any> = {}
): Promise<void> {
  const payload: Record<string, any> = {
    restaurantStatus,
    updatedAt: Date.now(),
    ...extra,
  };
  if (restaurantStatus === 'accepted') {
    // Riders get the call now - but never pull back an order a rider already took.
    const snap = await getDoc(doc(db, ORDERS_COLLECTION, orderId));
    const current = snap.exists() ? (snap.data() as any).deliveryStatus : undefined;
    if (!current || current === 'NONE' || current === 'REQUESTED') {
      payload.deliveryStatus = 'REQUESTED';
    }
    payload.timeline = { confirmed: nowTime() };
  }
  if (restaurantStatus === 'picked_up') {
    // "Handed to rider" from the restaurant side: the food has left the kitchen, so move the rider's
    // delivery forward too (otherwise the rider app and the customer tracking stay on the old step).
    const snap = await getDoc(doc(db, ORDERS_COLLECTION, orderId));
    const current = snap.exists() ? (snap.data() as any).deliveryStatus : undefined;
    if (current === 'ACCEPTED' || current === 'HEADING_TO_PICKUP' || current === 'ARRIVED_AT_RESTAURANT') {
      payload.deliveryStatus = 'PICKED_UP';
    }
    payload.status = 'PICKED_UP';
    payload.timeline = { pickedUp: nowTime() };
  }
  if (restaurantStatus === 'cancelled') {
    payload.status = 'CANCELLED';
    payload.deliveryStatus = 'NONE';
    payload.timeline = { cancelled: nowTime() };
  }
  await setDoc(doc(db, ORDERS_COLLECTION, orderId), payload, { merge: true });
}

/**
 * First rider wins. Uses a transaction so two riders can't take the same order.
 * Resolves true if this rider got it, false if someone else was faster.
 */
export async function claimDelivery(orderId: string, rider: Record<string, any>): Promise<boolean> {
  const ref = doc(db, ORDERS_COLLECTION, orderId);
  return runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return false;
    const data: any = snap.data();
    if (data.deliveryStatus !== 'REQUESTED') return false;
    tx.set(
      ref,
      {
        deliveryStatus: 'ACCEPTED',
        status: 'ASSIGNED',
        rider,
        riderId: rider.id || '',
        timeline: { assigned: nowTime() },
        updatedAt: Date.now(),
      },
      { merge: true }
    );
    return true;
  });
}

/** Rider's live GPS position, written to the order doc so the customer's tracking map can follow it. */
export async function pushRiderLocation(orderId: string, lat: number, lng: number): Promise<void> {
  await setDoc(
    doc(db, ORDERS_COLLECTION, orderId),
    { riderLocation: { lat, lng, updatedAt: Date.now() } },
    { merge: true }
  );
}

export async function pushDeliveryStatus(orderId: string, deliveryStatus: string): Promise<void> {
  const payload: Record<string, any> = { deliveryStatus, updatedAt: Date.now() };

  if (deliveryStatus === 'PICKED_UP' || deliveryStatus === 'HEADING_TO_CUSTOMER') {
    // Food leaves the restaurant when the rider starts heading to the customer
    payload.status = 'PICKED_UP';
    payload.restaurantStatus = 'picked_up';
    payload.timeline = { pickedUp: nowTime() };
  } else if (deliveryStatus === 'ARRIVED_AT_CUSTOMER') {
    payload.status = 'PICKED_UP';
    payload.restaurantStatus = 'picked_up';
  } else if (deliveryStatus === 'DELIVERED') {
    payload.status = 'DELIVERED';
    payload.restaurantStatus = 'completed';
    payload.completedAt = Date.now(); // used for revenue-by-day reports
    payload.timeline = { delivered: nowTime() };
  }
  await setDoc(doc(db, ORDERS_COLLECTION, orderId), payload, { merge: true });
}

/** Rider released the order (e.g. cancelled): put it back in the pool. */
export async function releaseDelivery(orderId: string): Promise<void> {
  await setDoc(
    doc(db, ORDERS_COLLECTION, orderId),
    {
      deliveryStatus: 'REQUESTED',
      status: 'PENDING',
      rider: null,
      riderId: '',
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

// ---------------------------------------------------------------------------
// Mappers: Firestore doc -> each app's own shape
// ---------------------------------------------------------------------------
export function docToRestaurantOrder(d: any): RestaurantOrder {
  const addr = d.deliveryAddress || {};
  return {
    id: d.id,
    restaurantId: d.restaurantId,
    customer: {
      name: d.customerName || addr.customerName || 'Customer',
      phone: d.phone || addr.phone || '',
      area: d.area || addr.area || 'Dhaka',
      address: d.address || addr.address || '',
      instructions: d.instructions || addr.instructions || '',
    },
    items: (d.items || []).map((it: any) => ({
      id: it.item?.id || it.id || 'item',
      name: it.item?.name || it.name || 'Item',
      quantity: it.quantity || 1,
      price: it.item?.price ?? it.price ?? 0,
      image: it.item?.image || it.image || '',
    })),
    subtotal: d.subtotal || 0,
    discount: d.discount || 0,
    deliveryFee: d.deliveryFee || 0,
    total: d.total || 0,
    paymentMethod: d.paymentMethod === 'cod' ? 'cod' : 'online',
    status: (d.restaurantStatus || 'new') as RestaurantOrder['status'],
    createdAt: d.createdAt || 'Just now',
    estimatedDeliveryTime: '25-35 min',
    cancelReason: d.cancelReason,
  };
}

export function docToRiderDelivery(d: any): RiderDelivery {
  const addr = d.deliveryAddress || {};
  const custArea = d.area || addr.area || 'Dhaka';
  const restArea = d.restaurantArea || custArea;

  const pickupPt =
    typeof d.restaurantLat === 'number' && typeof d.restaurantLng === 'number'
      ? { lat: d.restaurantLat, lng: d.restaurantLng }
      : coordsForArea(restArea, d.restaurantId || '');
  const dropPt =
    typeof d.customerLat === 'number' && typeof d.customerLng === 'number'
      ? { lat: d.customerLat, lng: d.customerLng }
      : coordsForArea(custArea, d.id || '');

  const km = Math.max(0.5, Math.round(haversineKm(pickupPt, dropPt) * 10) / 10);
  const pay = riderPayForDistance(km);

  return {
    id: d.id,
    orderId: d.id,
    restaurant: {
      id: d.restaurantId || '',
      name: d.restaurantName || 'Restaurant',
      address: d.restaurantAddress || restArea,
      area: restArea,
      phone: d.restaurantPhone || '',
      image: d.restaurantImage || '',
    },
    customer: {
      name: d.customerName || addr.customerName || 'Customer',
      phone: d.phone || addr.phone || '',
      address: d.address || addr.address || '',
      area: custArea,
      instructions: d.instructions || addr.instructions || '',
    },
    items: (d.items || []).map((it: any) => ({
      name: it.item?.name || it.name || 'Item',
      quantity: it.quantity || 1,
      price: it.item?.price ?? it.price ?? 0,
    })),
    subtotal: d.subtotal || 0,
    total: d.total || 0,
    paymentMethod: d.paymentMethod === 'cod' ? 'cod' : 'online',
    pickup: { ...pickupPt, name: d.restaurantName || 'Restaurant', address: d.restaurantAddress || restArea },
    dropoff: { ...dropPt, name: d.customerName || 'Customer', address: d.address || addr.address || custArea },
    distanceKm: km,
    estimatedTimeMinutes: Math.round(8 + km * 4),
    earning: { base: pay, distance: 0, bonus: 0, total: pay },
    status: (d.deliveryStatus === 'REQUESTED' ? 'REQUESTED' : d.deliveryStatus) as RiderDelivery['status'],
    createdAt: d.createdAt || 'Just now',
  } as RiderDelivery;
}

export interface CustomerPatch {
  status: string;
  rider?: any;
  stage: number;
  riderLocation?: { lat: number; lng: number; updatedAt: number };
  timeline?: Record<string, string>;
  createdAtMs?: number;
  cancelReason?: string;
  restaurantLoc?: { lat: number; lng: number };
  customerLoc?: { lat: number; lng: number };
  restaurantArea?: string;
  restaurantAddress?: string;
  restaurantPhone?: string;
}

const pt = (lat: any, lng: any) => (typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : undefined);

/** What the customer's tracking screen should show for this order doc. */
export function docToCustomerPatch(d: any): CustomerPatch {
  const rs = d.restaurantStatus || 'new';
  const ds = d.deliveryStatus || 'NONE';
  let status = 'received';

  if (rs === 'cancelled' || d.status === 'CANCELLED') status = 'cancelled';
  else if (ds === 'DELIVERED' || rs === 'completed') status = 'delivered';
  else if (ds === 'PICKED_UP' || ds === 'HEADING_TO_CUSTOMER' || ds === 'ARRIVED_AT_CUSTOMER' || rs === 'picked_up') status = 'on_the_way';
  else if (rs === 'preparing' || rs === 'ready') status = 'preparing';
  else if (rs === 'accepted') status = 'received';

  const r = d.rider;
  const rider = r
    ? {
        id: r.id || d.riderId || '',
        name: r.name || 'Rider',
        phone: r.phone || '',
        rating: r.rating || 0,
        vehicle: r.vehicle || `${r.vehicleType || 'motorcycle'} (${r.vehicleNumber || 'Bangladesh'})`,
        photo: r.photo || '',
      }
    : undefined;

  // Finer step for the tracking timeline: 0 placed, 1 accepted, 2 preparing, 3 picked up, 4 on the way, 5 delivered
  let stage = 0;
  if (ds === 'DELIVERED' || rs === 'completed') stage = 5;
  else if (ds === 'HEADING_TO_CUSTOMER' || ds === 'ARRIVED_AT_CUSTOMER') stage = 4;
  else if (ds === 'PICKED_UP' || rs === 'picked_up') stage = 3;
  else if (rs === 'preparing' || rs === 'ready') stage = 2;
  else if (rs === 'accepted') stage = 1;

  const loc = d.riderLocation;
  const riderLocation =
    loc && typeof loc.lat === 'number' && typeof loc.lng === 'number' && stage < 5 && status !== 'cancelled'
      ? { lat: loc.lat, lng: loc.lng, updatedAt: loc.updatedAt || 0 }
      : undefined;

  return {
    status,
    rider,
    stage,
    riderLocation,
    timeline: d.timeline && typeof d.timeline === 'object' ? d.timeline : undefined,
    createdAtMs: typeof d.createdAtMs === 'number' ? d.createdAtMs : undefined,
    cancelReason: d.cancelReason || undefined,
    restaurantLoc: pt(d.restaurantLat, d.restaurantLng),
    customerLoc: pt(d.customerLat, d.customerLng),
    restaurantArea: d.restaurantArea || undefined,
    restaurantAddress: d.restaurantAddress || undefined,
    restaurantPhone: d.restaurantPhone || undefined,
  };
}

/** Build a full customer Order from a Firestore doc (used when the order was placed on another device). */
export function docToCustomerOrder(d: any): Order {
  const patch = docToCustomerPatch(d);
  const addr = d.deliveryAddress || {};
  return {
    id: d.id,
    restaurantId: d.restaurantId || '',
    restaurantName: d.restaurantName || 'Restaurant',
    restaurantImage: d.restaurantImage || '',
    items: d.items || [],
    subtotal: d.subtotal || 0,
    deliveryFee: d.deliveryFee || 0,
    discount: d.discount || 0,
    total: d.total || 0,
    status: patch.status as Order['status'],
    paymentMethod: d.paymentMethod === 'cod' ? 'cod' : 'online',
    deliveryAddress: {
      customerName: d.customerName || addr.customerName || 'Customer',
      phone: d.phone || addr.phone || '',
      address: d.address || addr.address || '',
      area: d.area || addr.area || 'Dhaka',
      instructions: d.instructions || addr.instructions || '',
    },
    rider: patch.rider,
    stage: patch.stage,
    riderLocation: patch.riderLocation,
    timeline: patch.timeline,
    createdAtMs: patch.createdAtMs,
    cancelReason: patch.cancelReason,
    restaurantLoc: patch.restaurantLoc,
    customerLoc: patch.customerLoc,
    restaurantArea: patch.restaurantArea,
    restaurantAddress: patch.restaurantAddress,
    restaurantPhone: patch.restaurantPhone,
    createdAt: d.createdAt || '',
  };
}
