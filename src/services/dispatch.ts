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

export interface DispatchCheck {
  visible: boolean;
  /** Straight-line km from the rider to the restaurant (only when the order has a restaurant pin). */
  distanceKm?: number;
  /** True when the restaurant has no exact pin and the city-wide fallback was used. */
  cityWide?: boolean;
}

export function pickupPointOfOrder(d: any): LatLng | null {
  return typeof d?.restaurantLat === 'number' && typeof d?.restaurantLng === 'number'
    ? { lat: d.restaurantLat, lng: d.restaurantLng }
    : null;
}

/** Should this waiting order (Firestore doc) be shown to a rider standing at `riderPos`? */
export function checkOrderForRider(d: any, riderPos: LatLng | null): DispatchCheck {
  if (!riderPos) return { visible: false };

  const pickup = pickupPointOfOrder(d);
  if (pickup) {
    const km = Math.round(haversineKm(riderPos, pickup) * 10) / 10;
    return { visible: km <= RIDER_DISPATCH_RADIUS_KM, distanceKm: km };
  }

  // No exact restaurant pin: fall back to "rider is inside the order's city".
  const city = launchCityOf(d?.cityId || d?.restaurantArea || d?.area || '');
  if (!city) return { visible: true, cityWide: true };
  const centre = coordsForDistrict(districtOf(city.district));
  return { visible: haversineKm(riderPos, centre) <= city.serviceRadiusKm, cityWide: true };
}
