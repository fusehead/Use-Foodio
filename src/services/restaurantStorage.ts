import { Restaurant, MenuItem } from '../types';
import { cleanVariants, groupBySize } from '../utils/menuSizes';
import { AdminRestaurant } from '../types/admin';
import { districtOf } from '../data/bangladeshLocations';
import { geocodeAddressBariKoi } from './barikoiService';
import {
  saveRestaurantToFirestore as saveRestaurantRaw,
  patchRestaurantInFirestore as patchRestaurantRaw,
  deleteRestaurantFromFirestore,
  subscribeToRestaurants,
  getRestaurantsFromFirestore,
  fetchRestaurantsOrThrow,
  fetchRestaurantsViaRest,
  db,
} from './firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { scheduleState } from './openingHours';

const STORAGE_KEY = 'foodio_restaurants_catalog_v2';
const MIGRATION_FLAG = 'foodio_catalog_v2_initialized';

// Preset high quality food images for quick onboarding
export const PRESET_RESTAURANT_IMAGES = [
  { label: 'Burger & Fast Food', url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80' },
  { label: 'Biryani & Kacchi', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80' },
  { label: 'Pizza & Italian', url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80' },
  { label: 'Fried Chicken', url: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80' },
  { label: 'Traditional Bengali', url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80' },
  { label: 'Cafe & Bakery', url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80' },
  { label: 'Sweets & Desserts', url: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=800&q=80' },
];

export const PRESET_FOOD_IMAGES = [
  { label: 'Burger', url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80' },
  { label: 'Crispy Chicken', url: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=500&q=80' },
  { label: 'Kacchi Biryani', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&q=80' },
  { label: 'Pizza Slice', url: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=500&q=80' },
  { label: 'Loaded Wedges', url: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=500&q=80' },
  { label: 'Cold Beverage / Shake', url: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80' },
  { label: 'Chowmein / Noodles', url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=500&q=80' },
];

// In-memory cache for fast sync
let inMemoryRestaurants: Restaurant[] | null = null;
let isFirestoreListening = false;

/** Last problem loading restaurants from Firestore ('' when fine). Pages can show it instead of a blank list. */
let restaurantsLoadError = '';
export const getRestaurantsLoadError = (): string => restaurantsLoadError;

/**
 * Initialize real-time synchronization with Firestore.
 * Mobile networks / browsers sometimes break the live connection, so this also:
 *  - re-subscribes after an error, and
 *  - reads the restaurants over plain HTTPS in parallel (and keeps retrying) so they always show up.
 */
export function initFirestoreRestaurantsSync(): void {
  if (typeof window === 'undefined' || isFirestoreListening) return;
  isFirestoreListening = true;

  let gotData = false;

  const applyRemote = (remoteRestaurants: Restaurant[]) => {
    restaurantsLoadError = '';
    gotData = true;
    inMemoryRestaurants = remoteRestaurants;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteRestaurants));
      const adminRests = remoteRestaurants.map(r => toAdminRestaurant(r));
      localStorage.setItem('foodio_admin_restaurants', JSON.stringify(adminRests));
    } catch (e) {
      console.warn('Could not write remote restaurants to localStorage:', e);
    }
    window.dispatchEvent(new CustomEvent('foodio_restaurants_updated', { detail: remoteRestaurants }));
  };

  const listen = () => {
    subscribeToRestaurants(
      remoteRestaurants => {
        if (remoteRestaurants && remoteRestaurants.length > 0) {
          window.dispatchEvent(new CustomEvent('foodio_restaurants_live'));
          applyRemote(remoteRestaurants);
        }
        // An empty snapshot is NOT a reason to upload what this browser remembers: an old browser copy (test / deleted
        // restaurants) would come back to life in the database. Restaurants are only ever created from the admin panel.
      },
      err => {
        console.warn('Real-time listener notice:', err);
        restaurantsLoadError = String(err?.code || err?.message || 'Could not load restaurants');
        window.dispatchEvent(new CustomEvent('foodio_restaurants_updated'));
        // a failed listener is dead: start a new one shortly
        setTimeout(listen, 5000);
      }
    );
  };
  listen();

  // Second way in (starts straight away, in parallel with the live listener):
  // 1) a plain HTTPS read of the restaurants (works where the Firestore SDK connection is blocked)
  // 2) the Firestore SDK one-time fetch
  // It keeps retrying until the first data arrives, and then keeps refreshing every 60 s only while the
  // live listener is not delivering (so phones that cannot hold a live connection still stay up to date).
  let lastLive = 0;
  const origApply = applyRemote;
  const pull = async () => {
    if (Date.now() - lastLive < 90000 && gotData) return; // live listener is healthy
    let list: Restaurant[] | null = null;
    try {
      list = await fetchRestaurantsViaRest();
    } catch (e1: any) {
      try {
        list = await fetchRestaurantsOrThrow();
      } catch (e2: any) {
        if (!gotData) restaurantsLoadError = String(e2?.code || e2?.message || e1?.message || 'Could not load restaurants');
      }
    }
    if (list && list.length > 0) origApply(list);
  };
  pull();
  const timer = setInterval(() => {
    if (!gotData) pull();
    else if (Date.now() - lastLive >= 90000) pull();
  }, 8000);
  window.addEventListener('online', () => pull());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pull();
  });
  // remember when the live listener last delivered data
  const liveMark = () => (lastLive = Date.now());
  window.addEventListener('foodio_restaurants_live', liveMark);
  void timer;
}

// Auto-start sync in browser
if (typeof window !== 'undefined') {
  setTimeout(() => {
    initFirestoreRestaurantsSync();
  }, 100);
}

// Convert customer Restaurant model to AdminRestaurant model
export function toAdminRestaurant(r: Restaurant, existingAdmin?: Partial<AdminRestaurant>): AdminRestaurant {
  return {
    id: r.id,
    name: r.name,
    ownerName: existingAdmin?.ownerName || 'Merchant Partner',
    email: existingAdmin?.email || `${r.slug || r.id}@foodio.partner`,
    phone: r.phone || '+880 1700-000000',
    area: r.area || r.location || 'Dhaka',
    address: r.address || `${r.area}, Bangladesh`,
    cuisine: r.cuisine || ['Fast Food'],
    rating: r.rating || 0,
    reviewsCount: r.reviewCount || 0,
    totalOrders: existingAdmin?.totalOrders || 0,
    totalRevenue: existingAdmin?.totalRevenue || 0,
    commissionRate: existingAdmin?.commissionRate ?? 15,
    status: r.isOpen ? 'Active' : 'Closed',
    verificationStatus: existingAdmin?.verificationStatus || 'Verified',
    joinedDate: existingAdmin?.joinedDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    openingHours: r.openingHours || '10:00 AM - 10:30 PM',
    image: r.image || PRESET_RESTAURANT_IMAGES[0].url,
    logo: r.logo || undefined,
    payoutMethod: existingAdmin?.payoutMethod || 'bKash Merchant',
    payoutAccount: existingAdmin?.payoutAccount || r.phone || '01700000000',
  };
}

// Convert AdminRestaurant to Customer Restaurant model
export function fromAdminRestaurant(ar: AdminRestaurant, menu: MenuItem[] = []): Restaurant {
  const deliveryFee = 25;
  const minOrder = 120;
  const slug = ar.id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  return {
    id: ar.id,
    slug: slug || ar.id,
    name: ar.name,
    logo: ar.image,
    image: ar.image,
    cuisine: ar.cuisine.length ? ar.cuisine : ['Fast Food'],
    rating: ar.rating || 0,
    reviewCount: ar.reviewsCount || 0,
    deliveryTime: '20-30 min',
    deliveryTimeMinutes: 25,
    deliveryFee: deliveryFee,
    deliveryFeeFormatted: `৳${deliveryFee}`,
    minimumOrder: minOrder,
    minimumOrderFormatted: `৳${minOrder}`,
    isOpen: ar.status === 'Active',
    status: ar.status === 'Active' ? 'open' : 'closed',
    location: ar.area,
    address: ar.address,
    area: ar.area,
    featured: true,
    priceRange: '৳৳',
    popularDishes: menu.filter(m => m.popular).map(m => m.name),
    categories: Array.from(new Set(['All', ...ar.cuisine, ...menu.map(m => m.category)])),
    offers: [],
    openingHours: ar.openingHours || '10:00 AM - 10:30 PM',
    phone: ar.phone,
    about: `${ar.name} is a premier dining partner in ${ar.area}, Bangladesh offering freshly prepared specialties with fast doorstep delivery.`,
    menu: menu,
  };
}

/**
 * Get all stored restaurants
 */
/** A temporary pause ("closed for 30 min") ends by itself once its time is up. */
function reopenExpiredPauses(list: Restaurant[]): Restaurant[] {
  const now = Date.now();
  if (!list.some(r => r.pausedUntil && r.pausedUntil <= now)) return list;
  return list.map(r =>
    r.pausedUntil && r.pausedUntil <= now
      ? { ...r, isOpen: true, status: 'open' as const, pausedUntil: 0 }
      : r
  );
}

// Tell open pages when a pause runs out, so "Closed" flips back to "Open Now" without a reload
if (typeof window !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    if (inMemoryRestaurants?.some(r => r.pausedUntil && r.pausedUntil <= now && !r.isOpen)) {
      window.dispatchEvent(new CustomEvent('foodio_restaurants_updated', { detail: getStoredRestaurants() }));
    }
  }, 15000);
}

/**
 * Restaurant ratings are REAL: the average of the customers' published reviews, worked out by push-worker/rating-sync.js into
 * the public collection `restaurantRatings/{restaurantId}` = { rating, count }. A restaurant without reviews has rating 0 / count 0
 * (the app shows "New"). Whatever rating is stored on the restaurant document itself is ignored.
 */
const ratingMap = new Map<string, { rating: number; count: number }>();
let ratingsStarted = false;
function startRatingsSync(): void {
  if (ratingsStarted || typeof window === 'undefined') return;
  ratingsStarted = true;
  const listen = () => {
    try {
      onSnapshot(
        collection(db, 'restaurantRatings'),
        snap => {
          ratingMap.clear();
          snap.docs.forEach(d => {
            const x: any = d.data();
            const count = Number(x.count) || 0;
            if (count > 0) ratingMap.set(d.id, { rating: Number(x.rating) || 0, count });
          });
          window.dispatchEvent(new CustomEvent('foodio_restaurants_updated'));
        },
        err => {
          console.warn('Ratings listener notice:', err);
          setTimeout(listen, 15000);
        }
      );
    } catch (e) {
      console.warn('Could not start ratings sync:', e);
    }
  };
  listen();
}
if (typeof window !== 'undefined') setTimeout(startRatingsSync, 150);

/**
 * Opening hours: when the owner published a weekly schedule, a restaurant that is switched Open shows as Closed outside those hours
 * (Bangladesh time) and opens again by itself. `isOpen` is the value the whole app reads; `manualOpen` remembers what the owner chose.
 * These derived values are NEVER written back to Firestore (see forStorage below).
 */
function withSchedule(list: Restaurant[]): Restaurant[] {
  const now = new Date();
  return list.map(r => {
    const manual = r.manualOpen ?? r.isOpen;
    // the restaurant switched doorstep delivery off: customers can look at the menu but can not order
    if (manual && r.deliveryAvailable === false) {
      return { ...r, manualOpen: manual, isOpen: false, status: 'closed', closedBySchedule: true, nextOpenText: 'Not delivering right now' };
    }
    if (!manual || !r.weeklyHours || r.weeklyHours.length === 0) return { ...r, manualOpen: manual, closedBySchedule: false, nextOpenText: undefined };
    const st = scheduleState(r.weeklyHours, now);
    return { ...r, manualOpen: manual, isOpen: st.open, status: st.open ? 'open' : 'closed', closedBySchedule: !st.open, nextOpenText: st.open ? undefined : st.nextOpenText };
  });
}

/** Take the derived values off a restaurant before it is saved (locally or in Firestore). */
function forStorage(r: Restaurant): Restaurant {
  const out: Restaurant = { ...r };
  if (r.manualOpen !== undefined) {
    out.isOpen = r.manualOpen;
    out.status = r.manualOpen ? 'open' : 'closed';
  }
  delete out.manualOpen;
  delete out.closedBySchedule;
  delete out.nextOpenText;
  return out;
}
const saveRestaurantToFirestore = (r: Restaurant) => saveRestaurantRaw(forStorage(r));
const patchRestaurantInFirestore = (id: string, patch: Record<string, any>, full: Restaurant) => patchRestaurantRaw(id, patch, forStorage(full));

// Re-check every 30 s: when a restaurant opens or closes by its schedule, tell every screen (no reload needed).
let scheduleSignature = '';
if (typeof window !== 'undefined') {
  setInterval(() => {
    try {
      const sig = getStoredRestaurants().map(r => `${r.id}:${r.isOpen ? 1 : 0}`).join('|');
      if (scheduleSignature && sig !== scheduleSignature) window.dispatchEvent(new CustomEvent('foodio_restaurants_updated'));
      scheduleSignature = sig;
    } catch {
      /* ignore */
    }
  }, 30000);
}

function withRatings(list: Restaurant[]): Restaurant[] {
  return list.map(r => {
    const x = ratingMap.get(r.id);
    return { ...r, rating: x ? x.rating : 0, reviewCount: x ? x.count : 0 };
  });
}

export function getStoredRestaurants(): Restaurant[] {
  if (inMemoryRestaurants && inMemoryRestaurants.length > 0) {
    return withSchedule(withRatings(reopenExpiredPauses(inMemoryRestaurants)));
  }
  if (typeof window === 'undefined') return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    inMemoryRestaurants = parsed;
    return withSchedule(withRatings(reopenExpiredPauses(parsed)));
  } catch (e) {
    console.error('Failed to load stored restaurants:', e);
    return [];
  }
}

/**
 * Save restaurants locally and to Firestore, and notify subscribers
 */
export function saveStoredRestaurants(restaurants: Restaurant[]): void {
  restaurants = restaurants.map(forStorage);
  inMemoryRestaurants = restaurants;
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(restaurants));
    const adminRests = restaurants.map(r => toAdminRestaurant(r));
    localStorage.setItem('foodio_admin_restaurants', JSON.stringify(adminRests));
    
    // Broadcast event
    window.dispatchEvent(new CustomEvent('foodio_restaurants_updated', { detail: restaurants }));
  } catch (e) {
    console.error('Failed to save restaurants locally:', e);
  }
}

/**
 * Add a new restaurant (saves to localStorage and Firestore)
 */
export function addRestaurant(input: {
  name: string;
  ownerName?: string;
  phone: string;
  email?: string;
  area: string;
  address: string;
  lat?: number;
  lng?: number;
  cuisine: string[];
  image?: string;
  openingHours?: string;
  commissionRate?: number;
  deliveryFee?: number;
  minimumOrder?: number;
  menu?: MenuItem[];
}): Restaurant {
  const restaurants = getStoredRestaurants();
  // Location is set automatically from the selected district so the restaurant
  // shows up under that district straight away.
  const district = districtOf(input.area) || 'Dhaka';
  const rawId = 'rest-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
  const slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || rawId;
  const image = input.image?.trim() || PRESET_RESTAURANT_IMAGES[0].url;
  const deliveryFee = input.deliveryFee ?? 25;
  const minOrder = input.minimumOrder ?? 120;

  const newRestaurant: Restaurant = {
    id: rawId,
    slug: slug,
    name: input.name.trim(),
    logo: image,
    image: image,
    cuisine: input.cuisine.length ? input.cuisine : ['Fast Food'],
    rating: 0,
    reviewCount: 0,
    deliveryTime: '20-30 min',
    deliveryTimeMinutes: 25,
    deliveryFee: deliveryFee,
    deliveryFeeFormatted: `৳${deliveryFee}`,
    minimumOrder: minOrder,
    minimumOrderFormatted: `৳${minOrder}`,
    isOpen: true,
    status: 'open',
    location: district,
    address: input.address,
    area: district,
    lat: input.lat,
    lng: input.lng,
    featured: true,
    priceRange: '৳৳',
    popularDishes: input.menu?.filter(m => m.popular).map(m => m.name) || [],
    categories: Array.from(new Set(['All', ...input.cuisine, ...(input.menu?.map(m => m.category) || [])])),
    offers: [],
    openingHours: input.openingHours || '10:00 AM - 10:30 PM',
    phone: input.phone,
    about: `${input.name} is now open in ${district}, Bangladesh. Order freshly prepared dishes delivered straight to your home or office.`,
    menu: input.menu || [],
  };

  const updated = [newRestaurant, ...restaurants];
  saveStoredRestaurants(updated);

  // Sync to Firestore cloud database
  saveRestaurantToFirestore(newRestaurant).catch(err => {
    console.warn('Could not sync new restaurant to Firestore:', err);
  });

  // Pin the restaurant on the map from its address (Barikoi) so "Near me" is accurate.
  if (typeof input.lat !== 'number' || typeof input.lng !== 'number') {
    geocodeAddressBariKoi(input.address, district).then(pt => {
      if (pt) updateRestaurant(newRestaurant.id, { lat: pt.lat, lng: pt.lng });
    });
  }

  return newRestaurant;
}

/**
 * Update an existing restaurant (saves to localStorage and Firestore)
 */
export function updateRestaurant(id: string, updates: Partial<Restaurant>): Restaurant | null {
  const restaurants = getStoredRestaurants();
  const idx = restaurants.findIndex(r => r.id === id || r.slug === id);
  if (idx === -1) return null;

  const existing = restaurants[idx];
  const updated: Restaurant = {
    ...existing,
    ...updates,
    deliveryFeeFormatted: updates.deliveryFee !== undefined ? `৳${updates.deliveryFee}` : existing.deliveryFeeFormatted,
    minimumOrderFormatted: updates.minimumOrder !== undefined ? `৳${updates.minimumOrder}` : existing.minimumOrderFormatted,
  };

  // the open/closed switch itself changed: keep it, or saving would put the old value back
  if (updates.isOpen !== undefined) updated.manualOpen = updates.isOpen;

  restaurants[idx] = updated;
  saveStoredRestaurants(restaurants);

  // Sync to Firestore: send ONLY the fields that changed
  const patch: Record<string, any> = { ...updates };
  if (updates.deliveryFee !== undefined) patch.deliveryFeeFormatted = updated.deliveryFeeFormatted;
  if (updates.minimumOrder !== undefined) patch.minimumOrderFormatted = updated.minimumOrderFormatted;
  Object.keys(patch).forEach(k => patch[k] === undefined && delete patch[k]);
  patchRestaurantInFirestore(updated.id, patch, updated).catch(err => {
    console.warn('Could not sync updated restaurant to Firestore:', err);
    // The customers would keep seeing the old state - tell the person who made the change.
    if (typeof window !== 'undefined' && ('isOpen' in patch || 'status' in patch || 'weeklyHours' in patch || 'menu' in patch || 'deliveryAvailable' in patch || 'minimumOrder' in patch)) {
      alert('Saved on this screen, but could NOT be published to customers (cloud sync failed). Check the internet connection, then try again.');
    }
  });

  // Address or district changed (and no new pin given): re-pin it with Barikoi.
  const placeChanged =
    (updates.address !== undefined && updates.address !== existing.address) ||
    (updates.area !== undefined && updates.area !== existing.area);
  if (placeChanged && updates.lat === undefined && updates.lng === undefined) {
    geocodeAddressBariKoi(updated.address, districtOf(updated.area)).then(pt => {
      if (pt) updateRestaurant(updated.id, { lat: pt.lat, lng: pt.lng });
    });
  }

  return updated;
}

/**
 * Delete a restaurant (deletes from localStorage and Firestore)
 */
export function deleteRestaurant(id: string): boolean {
  const restaurants = getStoredRestaurants();
  const target = restaurants.find(r => r.id === id || r.slug === id);
  if (!target) return false;

  const filtered = restaurants.filter(r => r.id !== target.id);
  saveStoredRestaurants(filtered);

  // Sync deletion to Firestore
  deleteRestaurantFromFirestore(target.id).catch(err => {
    console.warn('Could not delete restaurant from Firestore:', err);
  });

  return true;
}

/**
 * Add a menu item to a restaurant (and sync to Firestore)
 */
export function addMenuItemToStore(
  restaurantId: string,
  item: Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>
): MenuItem | null {
  const restaurants = getStoredRestaurants();
  const rest = restaurants.find(r => r.id === restaurantId || r.slug === restaurantId);
  if (!rest) return null;

  const newItem: MenuItem = {
    id: 'item-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
    restaurantId: rest.id,
    restaurantName: rest.name,
    name: item.name.trim(),
    price: Number(item.price),
    description: item.description?.trim() || 'Freshly made with authentic ingredients.',
    image: item.image?.trim() || PRESET_FOOD_IMAGES[0].url,
    category: item.category?.trim() || 'Main Course',
    popular: !!item.popular,
    dietary: item.dietary || 'non-veg',
    spicy: !!item.spicy,
  };
  const sizes = cleanVariants(item.variants);
  if (sizes.length > 0) {
    newItem.variants = sizes;
    newItem.price = sizes[0].price;
  }

  rest.menu = [...(rest.menu || []), newItem];
  if (!rest.categories.includes(newItem.category)) {
    rest.categories.push(newItem.category);
  }
  if (newItem.popular && !rest.popularDishes.includes(newItem.name)) {
    rest.popularDishes.push(newItem.name);
  }

  saveStoredRestaurants(restaurants);

  // Sync updated restaurant with new menu item to Firestore
  saveRestaurantToFirestore(rest).catch(err => {
    console.warn('Could not sync menu item to Firestore:', err);
  });

  return newItem;
}

/**
 * Add many menu items to a restaurant in one go (single save + single Firestore sync).
 * Used by the admin CSV import.
 */
export function addMenuItemsBulkToStore(
  restaurantId: string,
  items: Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>[]
): MenuItem[] | null {
  const restaurants = getStoredRestaurants();
  const rest = restaurants.find(r => r.id === restaurantId || r.slug === restaurantId);
  if (!rest) return null;

  const stamp = Date.now().toString(36);
  const created: MenuItem[] = items.map((item, i) => {
    const sizes = cleanVariants(item.variants);
    return {
    id: `item-${stamp}-${i.toString(36)}${Math.random().toString(36).substring(2, 5)}`,
    restaurantId: rest.id,
    restaurantName: rest.name,
    name: item.name.trim(),
    price: sizes.length > 0 ? sizes[0].price : Number(item.price),
    description: item.description?.trim() || 'Freshly made with authentic ingredients.',
    image: item.image?.trim() || PRESET_FOOD_IMAGES[0].url,
    category: item.category?.trim() || 'Main Course',
    popular: !!item.popular,
    dietary: item.dietary || 'non-veg',
    spicy: !!item.spicy,
    ...(sizes.length > 0 ? { variants: sizes } : {}),
    };
  });

  rest.menu = [...(rest.menu || []), ...created];
  rest.categories = rest.categories || [];
  rest.popularDishes = rest.popularDishes || [];

  created.forEach(item => {
    if (!rest.categories.includes(item.category)) rest.categories.push(item.category);
    if (item.popular && !rest.popularDishes.includes(item.name)) rest.popularDishes.push(item.name);
  });

  saveStoredRestaurants(restaurants);

  saveRestaurantToFirestore(rest).catch(err => {
    console.warn('Could not sync imported menu to Firestore:', err);
  });

  return created;
}

/**
 * Update a menu item (and sync to Firestore)
 */
export function updateMenuItemInStore(
  restaurantId: string,
  itemId: string,
  updates: Partial<MenuItem>
): MenuItem | null {
  const restaurants = getStoredRestaurants();
  const rest = restaurants.find(r => r.id === restaurantId || r.slug === restaurantId);
  if (!rest || !rest.menu) return null;

  const itemIdx = rest.menu.findIndex(m => m.id === itemId);
  if (itemIdx === -1) return null;

  rest.menu[itemIdx] = { ...rest.menu[itemIdx], ...updates };
  if (updates.variants !== undefined) {
    const sizes = cleanVariants(updates.variants);
    rest.menu[itemIdx].variants = sizes;
    if (sizes.length > 0) rest.menu[itemIdx].price = sizes[0].price;
  }
  saveStoredRestaurants(restaurants);

  // Sync to Firestore
  saveRestaurantToFirestore(rest).catch(err => {
    console.warn('Could not sync updated menu item to Firestore:', err);
  });

  return rest.menu[itemIdx];
}

/**
 * Merge dishes that were imported one-per-size ("BBQ Pizza (8")", "BBQ Pizza (10")" ...) into single dishes
 * with selectable sizes. Returns how many dish rows were merged away.
 */
export function mergeMenuSizesInStore(restaurantId: string): number {
  const restaurants = getStoredRestaurants();
  const rest = restaurants.find(r => r.id === restaurantId || r.slug === restaurantId);
  if (!rest || !rest.menu) return 0;

  const before = rest.menu.length;
  rest.menu = groupBySize(rest.menu);
  const merged = before - rest.menu.length;
  if (merged === 0) return 0;

  rest.popularDishes = rest.menu.filter(m => m.popular).map(m => m.name);
  saveStoredRestaurants(restaurants);
  saveRestaurantToFirestore(rest).catch(err => {
    console.warn('Could not sync merged menu to Firestore:', err);
  });
  return merged;
}

/**
 * Delete a menu item (and sync to Firestore)
 */
export function deleteMenuItemFromStore(restaurantId: string, itemId: string): boolean {
  const restaurants = getStoredRestaurants();
  const rest = restaurants.find(r => r.id === restaurantId || r.slug === restaurantId);
  if (!rest || !rest.menu) return false;

  rest.menu = rest.menu.filter(m => m.id !== itemId);
  saveStoredRestaurants(restaurants);

  // Sync to Firestore
  saveRestaurantToFirestore(rest).catch(err => {
    console.warn('Could not sync menu item deletion to Firestore:', err);
  });

  return true;
}

/**
 * Remove every dish of one restaurant (and sync to Firestore)
 */
export function clearMenuInStore(restaurantId: string): number {
  const restaurants = getStoredRestaurants();
  const rest = restaurants.find(r => r.id === restaurantId || r.slug === restaurantId);
  if (!rest || !rest.menu?.length) return 0;

  const removed = rest.menu.length;
  rest.menu = [];
  rest.popularDishes = [];
  saveStoredRestaurants(restaurants);
  saveRestaurantToFirestore(rest).catch(err => {
    console.warn('Could not sync cleared menu to Firestore:', err);
    window.alert('The menu could not be removed on the server. Check your connection and try again.');
  });
  return removed;
}

/**
 * Clear all restaurants
 */
export function clearAllRestaurantsFromStore(): void {
  const current = getStoredRestaurants();
  current.forEach(r => {
    deleteRestaurantFromFirestore(r.id).catch(() => {});
  });
  saveStoredRestaurants([]);
}

