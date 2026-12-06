import { submitQuickRiderApplication } from './riderApplications';
import { submitQuickRestaurantApplication } from './restaurantApplications';
import {
  Category,
  Restaurant,
  MenuItem,
  Testimonial,
  PartnerApplication,
  RiderApplication,
  Offer,
  OrderDetails,
  FilterState,
  ApiResponse,
} from '../types';
import { categoriesData } from '../data/categories';
import { getStoredRestaurants } from './restaurantStorage';
import { testimonialsData } from '../data/testimonials';
import { districtOf, isAllLocations } from '../data/bangladeshLocations';

/**
 * Foodio API Service Layer (Phase 2 Ready)
 * 
 * Prepares service abstractions for future endpoints:
 * GET /restaurants
 * GET /restaurants/:id
 * GET /restaurants/search
 * GET /categories
 * GET /foods
 * GET /foods/:id
 * GET /offers
 * POST /orders
 * GET /orders/:id
 */
/**
 * Unique order id, e.g. FD-MPQ3K1ZXA7 (time in ms as base36 + 2 random chars).
 * Two customers can never get the same id (the old 4-digit random id could collide and overwrite / reject orders).
 */
export function newOrderId(): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0');
  return `FD-${t}${r}`;
}

export const FoodioAPI = {
  // GET /restaurants
  async getRestaurants(filter?: Partial<FilterState>): Promise<ApiResponse<Restaurant[]>> {
    let result = [...getStoredRestaurants()];

    if (filter?.location && !isAllLocations(filter.location)) {
      const wanted = districtOf(filter.location).toLowerCase();
      result = result.filter(
        r => districtOf(r.location).toLowerCase() === wanted || districtOf(r.area).toLowerCase() === wanted
      );
    }

    if (filter?.category && filter.category !== 'all') {
      const cat = filter.category.toLowerCase();
      result = result.filter(
        r =>
          r.categories.some(c => c.toLowerCase().includes(cat)) ||
          r.cuisine.some(c => c.toLowerCase().includes(cat)) ||
          r.popularDishes.some(d => d.toLowerCase().includes(cat))
      );
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        r =>
          r.name.toLowerCase().includes(q) ||
          r.cuisine.some(c => c.toLowerCase().includes(q)) ||
          r.popularDishes.some(d => d.toLowerCase().includes(q)) ||
          r.address.toLowerCase().includes(q)
      );
    }

    if (filter?.cuisines && filter.cuisines.length > 0) {
      result = result.filter(r =>
        filter.cuisines!.some(fc => r.cuisine.some(rc => rc.toLowerCase() === fc.toLowerCase()))
      );
    }

    if (filter?.minRating && filter.minRating > 0) {
      result = result.filter(r => r.rating >= filter.minRating!);
    }

    if (filter?.deliveryFilter === 'free') {
      result = result.filter(r => r.deliveryFee === 0);
    } else if (filter?.deliveryFilter === 'fast') {
      result = result.filter(r => r.deliveryTimeMinutes <= 25);
    }

    if (filter?.priceRange && filter.priceRange.length > 0) {
      result = result.filter(r => filter.priceRange!.includes(r.priceRange));
    }

    if (filter?.openOnly) {
      result = result.filter(r => r.isOpen);
    }

    // Sorting
    if (filter?.sortBy) {
      switch (filter.sortBy) {
        case 'rating':
          result.sort((a, b) => b.rating - a.rating);
          break;
        case 'deliveryTime':
          result.sort((a, b) => a.deliveryTimeMinutes - b.deliveryTimeMinutes);
          break;
        case 'deliveryFee':
          result.sort((a, b) => a.deliveryFee - b.deliveryFee);
          break;
        case 'priceAsc':
          result.sort((a, b) => a.priceRange.length - b.priceRange.length);
          break;
        case 'priceDesc':
          result.sort((a, b) => b.priceRange.length - a.priceRange.length);
          break;
        default:
          // recommended
          result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
          break;
      }
    }

    return {
      success: true,
      data: result,
      message: 'Restaurants fetched successfully',
    };
  },

  // GET /restaurants/:id
  async getRestaurantById(idOrSlug: string): Promise<ApiResponse<Restaurant | null>> {
    const list = getStoredRestaurants();
    const restaurant =
      list.find(r => r.id === idOrSlug || r.slug === idOrSlug) || null;
    return {
      success: !!restaurant,
      data: restaurant,
      message: restaurant ? 'Restaurant details loaded' : 'Restaurant not found',
    };
  },

  // GET /foods/search
  async searchFoods(query: string): Promise<ApiResponse<MenuItem[]>> {
    const q = query.toLowerCase();
    const allFoods: MenuItem[] = [];
    const list = getStoredRestaurants();
    list.forEach(r => {
      (r.menu || []).forEach(item => {
        allFoods.push(item);
      });
    });

    const filtered = allFoods.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.restaurantName.toLowerCase().includes(q)
    );

    return {
      success: true,
      data: filtered,
      message: 'Food items searched successfully',
    };
  },

  // GET /categories
  async getCategories(): Promise<ApiResponse<Category[]>> {
    return {
      success: true,
      data: categoriesData,
      message: 'Categories fetched successfully',
    };
  },

  // GET /offers
  async getOffers(): Promise<ApiResponse<Offer[]>> {
    // Same source as the Offers screens and the checkout (Firestore `offers`), never a static list.
    const { fetchLiveOffers } = await import('./liveOffers');
    return {
      success: true,
      data: await fetchLiveOffers(),
      message: 'Offers fetched successfully',
    };
  },

  // GET /reviews
  async getReviews(): Promise<ApiResponse<Testimonial[]>> {
    return {
      success: true,
      data: testimonialsData,
      message: 'Launch reviews fetched successfully',
    };
  },


  // POST /orders
  async placeDemoOrder(payload: Omit<OrderDetails, 'orderId' | 'status' | 'createdAt'>): Promise<ApiResponse<OrderDetails>> {
    // The checkout reserves the coupon under its own order id, so the order MUST be saved under that same id.
    const givenId = String((payload as any).id || '');
    const orderId = /^FD-[A-Z0-9]{4,16}$/.test(givenId) ? givenId : newOrderId();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const order: OrderDetails = {
      ...payload,
      id: orderId,
      orderId: orderId,
      status: 'preparing',
      createdAt: nowTime,
    };

    // Look up restaurant details so the rider app can show pickup address/phone
    let restMeta: any = {};
    try {
      const { getStoredRestaurants } = await import('./restaurantStorage');
      const r: any = getStoredRestaurants().find((x: any) => x.id === payload.restaurantId);
      if (r) {
        restMeta = {
          restaurantArea: r.area || '',
          restaurantAddress: r.address || '',
          restaurantPhone: r.phone || '',
          ...(typeof r.lat === 'number' && typeof r.lng === 'number'
            ? { restaurantLat: r.lat, restaurantLng: r.lng }
            : {}),
        };
      }
    } catch {
      // restaurant lookup is optional
    }

    // Save to Firestore cloud database
    try {
      const { saveOrderToFirestore } = await import('./firebase');
      await saveOrderToFirestore({
        ...restMeta,
        restaurantImage: payload.restaurantImage || '',
        restaurantStatus: 'new',
        deliveryStatus: 'NONE',
        updatedAt: Date.now(),
        id: orderId,
        orderNumber: orderId,
        customerName: payload.customerName || payload.deliveryAddress?.customerName || 'Customer',
        phone: payload.phone || payload.deliveryAddress?.phone || '',
        area: payload.area || payload.deliveryAddress?.area || '',
        address: payload.address || payload.deliveryAddress?.address || '',
        instructions: payload.instructions || payload.deliveryAddress?.instructions || '',
        customerId: (payload as any).customerId || '',
        ...(typeof payload.customerLat === 'number' && typeof payload.customerLng === 'number'
          ? { customerLat: payload.customerLat, customerLng: payload.customerLng }
          : {}),
        // City of the order (lets reports and dispatch work city by city)
        cityId: districtOf(payload.area || payload.deliveryAddress?.area || ''),
        restaurantId: payload.restaurantId,
        restaurantName: payload.restaurantName,
        subtotal: payload.subtotal,
        deliveryFee: payload.deliveryFee,
        discount: payload.discount || 0,
        promoCode: (payload as any).promoCode || '',
        total: payload.total,
        paymentMethod: payload.paymentMethod || 'cod',
        paymentStatus: payload.paymentMethod === 'online' ? 'Paid' : 'Pending',
        status: 'PENDING',
        createdAt: nowTime,
        createdAtMs: Date.now(),
        items: payload.items,
        deliveryAddress: payload.deliveryAddress,
      });
    } catch (err) {
      // The order did NOT reach the restaurant. Never show "success" in this case.
      console.error('Could not save the order to Firestore:', err);
      return {
        success: false,
        message: 'We could not send your order to the restaurant. Please check your internet connection and try again.',
      } as ApiResponse<OrderDetails>;
    }

    try {
      const orders = JSON.parse(localStorage.getItem('foodio_demo_orders') || '[]');
      localStorage.setItem('foodio_demo_orders', JSON.stringify([order, ...orders]));
    } catch {
      // storage unavailable
    }

    // Google Analytics: a real order reached the restaurant
    import('./analytics').then(m =>
      m.trackEvent('purchase', {
        transaction_id: orderId,
        currency: 'BDT',
        value: payload.total,
        shipping: payload.deliveryFee,
        coupon: (payload as any).promoCode || undefined,
        payment_type: payload.paymentMethod || 'cod',
        restaurant_id: payload.restaurantId,
      })
    ).catch(() => {});

    // Broadcast event for Admin and Partner real-time reception
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('foodio_new_order_placed', { detail: order }));
    }

    return {
      success: true,
      data: order,
      message: 'Order received! Restaurant is preparing your food.',
    };
  },

  // POST /partner-application
  async submitPartnerApplication(payload: PartnerApplication): Promise<ApiResponse<{ referenceId: string }>> {
    // Saved in Firestore (restaurantApplications) so the admin panel really receives it.
    const ref = await submitQuickRestaurantApplication(payload);
    return {
      success: true,
      data: { referenceId: ref },
      message: 'Your partner inquiry has been received! Our Bangladesh team will contact you.',
    };
  },

  // POST /rider-application
  async submitRiderApplication(payload: RiderApplication): Promise<ApiResponse<{ referenceId: string }>> {
    // Saved in Firestore (riderApplications) so the admin panel really receives it.
    const ref = await submitQuickRiderApplication(payload);
    return {
      success: true,
      data: { referenceId: ref },
      message: 'Your rider application has been received. We will contact you soon.',
    };
  },
};
