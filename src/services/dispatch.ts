/**
 * Rider dispatch: a new delivery request is "called" only to riders who are close to the restaurant.
 * Rule: the rider's live GPS must be within RIDER_DISPATCH_RADIUS_KM of the restaurant's exact map pin.
 *
 * The order document carries the restaurant pin (restaurantLat / restaurantLng, copied when the order is placed).
 * If a restaurant has no exact pin yet, the order is shown city-wide (riders inside that launch city's radius)
 * so it never gets stuck with nobody to take it.
 */
import { launchCityOf, coordsForDistrict, districtOf } from '../data/bangladeshLocations';
import { haversineKm, LatLng } from './nearby';

export const RIDER_DISPATCH_RADIUS_KM = 2;

/**
 * An order nobody takes is shown to riders further away as it waits, so it never gets stuck.
 * `afterSec` = seconds the order has been waiting for a rider, `km` = max distance from the restaurant
 * (null = every rider in the order's city).
 */
export const DISPATCH_WIDENING: { afterSec: number; km: number | null }[] = [
  { afterSec: 0, km: RIDER_DISPATCH_RADIUS_KM },
  { afterSec: 120, km: 4 },
  { afterSec: 240, km: 6 },
  { afterSec: 360, km: null },
];

/** The admin panel raises an alert when an order has waited this long (minutes) and still no rider took it. */
export const ADMIN_ALERT_AFTER_MIN = 5;

/** When did this order start waiting for a rider? (requestedAt is written when the restaurant accepts / a rider releases it.) */
export function waitingSinceOf(d: any): number {
  if (typeof d?.requestedAt === 'number') return d.requestedAt;
  if (typeof d?.updatedAt === 'number') return d.updatedAt; // older orders without requestedAt
  return 0;
}

/** Current search radius (km) for a waiting order; null = whole city. */
export function dispatchRadiusKm(d: any, now: number = Date.now()): number | null {
  const since = waitingSinceOf(d);
  const waitedSec = since ? Math.max(0, (now - since) / 1000) : 0;
  let km: number | null = RIDER_DISPATCH_RADIUS_KM;
  for (const step of DISPATCH_WIDENING) if (waitedSec >= step.afterSec) km = step.km;
  return km;
}

export interface DispatchCheck {
  visible: boolean;
  /** Straight-line km from the rider to the restaurant (only when the order has a restaurant pin). */
  distanceKm?: number;
  /** True when the restaurant has no exact pin (or the order has waited long) and the city-wide rule was used. */
  cityWide?: boolean;
  /** The radius that applied right now (null = whole city). */
  radiusKm?: number | null;
}

export function pickupPointOfOrder(d: any): LatLng | null {
  return typeof d?.restaurantLat === 'number' && typeof d?.restaurantLng === 'number'
    ? { lat: d.restaurantLat, lng: d.restaurantLng }
    : null;
}

/** Should this waiting order (Firestore doc) be shown to a rider standing at `riderPos`? */
export function checkOrderForRider(d: any, riderPos: LatLng | null, now: number = Date.now()): DispatchCheck {
  if (!riderPos) return { visible: false };

  const pickup = pickupPointOfOrder(d);
  const radiusKm = dispatchRadiusKm(d, now);
  if (pickup && radiusKm !== null) {
    const km = Math.round(haversineKm(riderPos, pickup) * 10) / 10;
    return { visible: km <= radiusKm, distanceKm: km, radiusKm };
  }

  // No exact restaurant pin, or the order has waited so long that every rider in the city may take it:
  // fall back to "rider is inside the order's city".
  const city = launchCityOf(d?.cityId || d?.restaurantArea || d?.area || '');
  if (!city) return { visible: true, cityWide: true, radiusKm };
  const centre = coordsForDistrict(districtOf(city.district));
  return { visible: haversineKm(riderPos, centre) <= city.serviceRadiusKm, cityWide: true, radiusKm };
}
