/**
 * Customer order tracking helpers: live ETA, step copy and map points.
 * Pure functions, no Firebase - easy to reason about and to test.
 */
import type { Order } from '../types';
import { coordsForArea, haversineKm } from './orderSync';

export type LatLng = { lat: number; lng: number };

export interface TrackStep {
  key: 'placed' | 'accepted' | 'preparing' | 'pickedUp' | 'onTheWay' | 'delivered';
  label: string;
  hint: string;
  /** key in order.timeline that holds the real clock time of this step */
  timeKey?: string;
}

export const TRACK_STEPS: TrackStep[] = [
  { key: 'placed', label: 'Order placed', hint: 'Waiting for the restaurant to accept' },
  { key: 'accepted', label: 'Restaurant accepted', hint: 'Your order is confirmed', timeKey: 'confirmed' },
  { key: 'preparing', label: 'Preparing your food', hint: 'The kitchen is cooking' },
  { key: 'pickedUp', label: 'Picked up by rider', hint: 'Food has left the restaurant', timeKey: 'pickedUp' },
  { key: 'onTheWay', label: 'On the way', hint: 'Rider is heading to you' },
  { key: 'delivered', label: 'Delivered', hint: 'Enjoy your meal!', timeKey: 'delivered' },
];

export interface StageCopy {
  title: string;
  subtitle: string;
}

export function stageCopy(stage: number, hasRider: boolean): StageCopy {
  switch (stage) {
    case 0:
      return { title: 'Waiting for the restaurant', subtitle: 'We sent your order to the kitchen. They will accept it in a moment.' };
    case 1:
      return { title: 'Order accepted', subtitle: hasRider ? 'A rider is on the way to the restaurant.' : 'We are finding a rider for you.' };
    case 2:
      return { title: 'Your food is being prepared', subtitle: hasRider ? 'Your rider is waiting to pick it up fresh.' : 'The kitchen is cooking your order.' };
    case 3:
      return { title: 'Rider picked up your order', subtitle: 'Your food just left the restaurant.' };
    case 4:
      return { title: 'Your order is on the way', subtitle: 'Your rider is heading to your address.' };
    default:
      return { title: 'Delivered', subtitle: 'Your order has arrived. Enjoy your meal!' };
  }
}

export function restaurantPoint(order: Order): LatLng {
  return order.restaurantLoc || coordsForArea(order.restaurantArea || order.deliveryAddress.area, order.restaurantId);
}

export function customerPoint(order: Order): LatLng {
  return order.customerLoc || coordsForArea(order.deliveryAddress.area, order.id);
}

/** Straight-line km x 1.3 ~ road distance in town. Minimum 0.5 km. */
export function roadKm(a: LatLng, b: LatLng): number {
  return Math.max(0.5, Math.round(haversineKm(a, b) * 1.3 * 10) / 10);
}

/** Minutes to ride a distance (~15 km/h average in Bangladeshi city traffic) + 2 min to find the door. */
const rideMinutes = (km: number) => Math.round(km * 4 + 2);

/**
 * Minutes left until delivery, from what we actually know:
 *  - stage 4: rider's live GPS distance to you (falls back to restaurant -> you)
 *  - stage 3: restaurant -> you
 *  - earlier stages: remaining kitchen time + pickup + the ride
 */
export function etaMinutes(order: Order): number | null {
  const stage = order.status === 'delivered' ? 5 : order.stage ?? 0;
  if (order.status === 'cancelled' || stage >= 5) return null;

  const rest = restaurantPoint(order);
  const cust = customerPoint(order);
  const ride = rideMinutes(roadKm(rest, cust));

  if (stage === 4) {
    return order.riderLocation ? Math.max(1, rideMinutes(roadKm(order.riderLocation, cust))) : ride;
  }
  if (stage === 3) return ride;
  if (stage === 2) return 8 + 3 + ride;
  if (stage === 1) return 15 + 5 + ride;
  return 8 + 15 + 5 + ride;
}

export function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** "just now", "40 sec ago", "3 min ago" */
export function ago(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s} sec ago`;
  return `${Math.round(s / 60)} min ago`;
}

export function stageNotification(stage: number, status: string, orderId: string, restaurant: string): { title: string; message: string } | null {
  if (status === 'cancelled') return { title: 'Order cancelled', message: `Order #${orderId} from ${restaurant} was cancelled.` };
  switch (stage) {
    case 1:
      return { title: 'Order accepted ✅', message: `${restaurant} accepted order #${orderId}.` };
    case 2:
      return { title: 'Preparing your food 👨‍🍳', message: `${restaurant} is cooking order #${orderId}.` };
    case 3:
      return { title: 'Rider picked up your order 🛵', message: `Order #${orderId} has left ${restaurant}.` };
    case 4:
      return { title: 'Your order is on the way 🚀', message: `Order #${orderId} is heading to your address.` };
    case 5:
      return { title: 'Order delivered 🎉', message: `Order #${orderId} has arrived. Enjoy your meal! Rate your rider in tracking.` };
    default:
      return null;
  }
}
