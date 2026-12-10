/**
 * Delivery range check: is the customer's pinned location inside the restaurant's delivery radius?
 * Radius = restaurant.deliveryRadiusKm, else the launch city's serviceRadiusKm, else 10 km.
 */
import type { Restaurant } from '../types';
import { launchCityOf } from '../data/bangladeshLocations';
import { haversineKm, restaurantPoint, LatLng } from './nearby';
import { getPlatformPublic } from './platformStore';

export const DEFAULT_RADIUS_KM = 10;

export type RangeStatus =
  | 'ok' // inside the radius
  | 'too_far' // outside the radius -> block the order
  | 'need_pin' // restaurant has an exact pin but the customer has not pinned yet
  | 'unchecked'; // restaurant has no exact pin, so a fair check is not possible

export interface RangeResult {
  status: RangeStatus;
  distanceKm?: number;
  radiusKm: number;
}

export function radiusFor(r: Restaurant | undefined): number {
  const platformMax = getPlatformPublic().maxDeliveryDistanceKm || DEFAULT_RADIUS_KM;
  if (!r) return platformMax;
  if (typeof r.deliveryRadiusKm === 'number' && r.deliveryRadiusKm > 0) return r.deliveryRadiusKm;
  return launchCityOf(r.location || r.area)?.serviceRadiusKm ?? platformMax;
}

export function checkDeliveryRange(r: Restaurant | undefined, customer: LatLng | null): RangeResult {
  const radiusKm = radiusFor(r);
  if (!r) return { status: 'unchecked', radiusKm };
  const rp = restaurantPoint(r);
  if (rp.approx) return { status: 'unchecked', radiusKm };
  if (!customer) return { status: 'need_pin', radiusKm };
  const distanceKm = Math.round(haversineKm(customer, rp) * 10) / 10;
  return { status: distanceKm <= radiusKm ? 'ok' : 'too_far', distanceKm, radiusKm };
}
