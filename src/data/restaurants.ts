import { Restaurant } from '../types';
import { getStoredRestaurants } from '../services/restaurantStorage';

/**
 * Clean Launch-Ready Restaurant Data:
 * Mock restaurants removed as requested by store owner.
 * Real restaurants and menu items are dynamically added and managed via the Admin Panel (/admin/restaurants).
 */
export const restaurantsData: Restaurant[] = [];

export const getRestaurantsData = (): Restaurant[] => {
  return getStoredRestaurants();
};
