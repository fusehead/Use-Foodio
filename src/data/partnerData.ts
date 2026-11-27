import {
  PartnerRestaurant,
  PartnerMenuItem,
  RestaurantOrder,
  PartnerReview,
  PartnerNotification,
  DailyAnalytics,
  WeeklyOpeningHours,
} from '../types';

export const initialWeeklyHours: WeeklyOpeningHours[] = [
  { day: 'Monday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
  { day: 'Tuesday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
  { day: 'Wednesday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
  { day: 'Thursday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
  { day: 'Friday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
  { day: 'Saturday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
  { day: 'Sunday', isOpen: true, slots: [{ open: '10:00 AM', close: '10:30 PM' }] },
];

export const initialPartnerRestaurant: PartnerRestaurant = {
  id: '',
  name: 'My Restaurant',
  ownerName: 'Owner',
  logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=200&q=80',
  coverImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
  description: 'Welcome to your restaurant management dashboard. Add menu items and start taking orders.',
  cuisine: ['Local Cuisine'],
  category: 'Restaurant',
  address: 'Dhaka',
  area: 'Dhaka',
  city: 'Bangladesh',
  phone: '+880 1700-000000',
  email: 'partner@foodio.com.bd',
  rating: 5.0,
  reviewCount: 0,
  status: 'closed',
  openingHours: initialWeeklyHours,
  deliverySettings: {
    isDeliveryAvailable: true,
    preparationTimeMinutes: 20,
    minimumOrderAmount: 100,
    deliveryRadiusKm: 8,
    specialInstructions: 'Freshly packed orders.',
  },
  tradeLicenseNumber: '',
  yearsInOperation: 1,
  employeeCount: 4,
};

export const initialPartnerMenuItems: PartnerMenuItem[] = [];
export const initialPartnerCategories: string[] = ['Main Course', 'Appetizers', 'Beverages', 'Desserts'];
export const initialPartnerOrders: RestaurantOrder[] = [];
export const initialPartnerReviews: PartnerReview[] = [];
export const initialPartnerNotifications: PartnerNotification[] = [];

export const initialDailyAnalytics: DailyAnalytics[] = [
  { date: '2026-10-19', day: 'Mon', revenue: 0, orders: 0 },
  { date: '2026-10-20', day: 'Tue', revenue: 0, orders: 0 },
  { date: '2026-10-21', day: 'Wed', revenue: 0, orders: 0 },
  { date: '2026-10-22', day: 'Thu', revenue: 0, orders: 0 },
  { date: '2026-10-23', day: 'Fri', revenue: 0, orders: 0 },
  { date: '2026-10-24', day: 'Sat', revenue: 0, orders: 0 },
  { date: '2026-10-25', day: 'Sun', revenue: 0, orders: 0 },
];
