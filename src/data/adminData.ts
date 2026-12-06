import { LAUNCH_CITIES } from './bangladeshLocations';
import {
  AdminUser,
  AdminOrder,
  AdminRestaurant,
  RestaurantApplication,
  AdminRider,
  RiderApplication,
  AdminCustomer,
  AdminDelivery,
  AdminSettlement,
  AdminReview,
  AdminOffer,
  AdminCategory,
  AdminServiceArea,
  AdminPlatformNotification,
  AdminActivityLog,
  AdminPlatformSettings,
} from '../types/admin';

export const initialAdminUser: AdminUser = {
  id: 'admin-master',
  name: 'Foodio',
  email: 'ahnaf.mahir@usefoodio.com',
  role: 'Super Admin',
  phone: '+880 1711-697608',
  permissions: ['view', 'create', 'update', 'delete', 'approve', 'reject', 'suspend', 'assign', 'refund', 'settle', 'export'],
  status: 'active',
  lastLogin: 'Active Session',
};

// Clean Baseline Analytics (Computed dynamically from real orders)
export const initial7DaysOrderAnalytics = [
  { day: 'Mon', total: 0, completed: 0, cancelled: 0, pending: 0 },
  { day: 'Tue', total: 0, completed: 0, cancelled: 0, pending: 0 },
  { day: 'Wed', total: 0, completed: 0, cancelled: 0, pending: 0 },
  { day: 'Thu', total: 0, completed: 0, cancelled: 0, pending: 0 },
  { day: 'Fri', total: 0, completed: 0, cancelled: 0, pending: 0 },
  { day: 'Sat', total: 0, completed: 0, cancelled: 0, pending: 0 },
  { day: 'Sun (Today)', total: 0, completed: 0, cancelled: 0, pending: 0 },
];

export const initial7DaysRevenueAnalytics = [
  { day: 'Mon', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
  { day: 'Tue', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
  { day: 'Wed', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
  { day: 'Thu', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
  { day: 'Fri', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
  { day: 'Sat', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
  { day: 'Sun (Today)', gross: 0, commission: 0, restaurantPayable: 0, riderPayable: 0 },
];

// Clean launch state: No mock records
export const initialOrders: AdminOrder[] = [];
export const initialRestaurants: AdminRestaurant[] = [];
export const initialCustomers: AdminCustomer[] = [];
export const initialRiders: AdminRider[] = [];
export const initialDeliveries: AdminDelivery[] = [];
export const initialSettlements: AdminSettlement[] = [];
export const initialReviews: AdminReview[] = [];
export const initialOffers: AdminOffer[] = [];
export const initialRestaurantApplications: RestaurantApplication[] = [];
export const initialRiderApplications: RiderApplication[] = [];
export const initialPlatformNotifications: AdminPlatformNotification[] = [];
export const initialActivityLogs: AdminActivityLog[] = [];

// Production categories for restaurant onboarding in Bangladesh
export const initialCategories: AdminCategory[] = [
  { id: 'CAT-1', name: 'Biryani & Kacchi', banglaName: 'বিরিয়ানি ও কাচ্চি', icon: '🍲', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 1 },
  { id: 'CAT-2', name: 'Burgers & Fast Food', banglaName: 'বার্গার ও ফাস্টফুড', icon: '🍔', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 2 },
  { id: 'CAT-3', name: 'Pizza & Pasta', banglaName: 'পিজ্জা ও পাস্তা', icon: '🍕', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 3 },
  { id: 'CAT-4', name: 'Bengali Feast & Rice', banglaName: 'দেশি খাবার ও ভাত', icon: '🍚', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 4 },
  { id: 'CAT-5', name: 'Fried Chicken', banglaName: 'ফ্রাইড চিকেন', icon: '🍗', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 5 },
  { id: 'CAT-6', name: 'Cafe & Shakes', banglaName: 'ক্যাফে ও শেকস', icon: '🥤', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 6 },
  { id: 'CAT-7', name: 'Sweets & Bakery', banglaName: 'মিষ্টি ও বেকারি', icon: '🧁', restaurantsCount: 0, itemsCount: 0, isActive: true, displayOrder: 7 },
];

// Service areas: the 8 divisions of Bangladesh (districts listed as sub-areas)
/** One zone per launch city, so the admin can switch each city on / off on its own. */
export const initialServiceAreas: AdminServiceArea[] = LAUNCH_CITIES.filter(c => c.isActive).map((c, i) => ({
  id: `ZONE-${String(i + 1).padStart(2, '0')}`,
  name: c.district,
  bengaliName: c.bn,
  subDistricts: [],
  restaurantsCount: 0,
  ridersCount: 0,
  activeOrders: 0,
  deliveryAvailable: true,
  status: 'Operational' as const,
}));

export const initialPlatformSettings: AdminPlatformSettings = {
  general: {
    platformName: 'Foodio',
    supportPhone: '+880 1711-697608',
    supportEmail: 'support@usefoodio.com',
    supportAddress: 'Serving all 64 districts of Bangladesh',
    emergencyHotline: '+880 09617-00-88-77',
    maintenanceMode: false,
  },
  orders: {
    minimumOrderAmount: 100,
    maxDeliveryDistanceKm: 12,
    orderAcceptanceTimeoutMins: 5,
    allowCustomerCancellationBeforeMins: 3,
    taxPercentage: 0,
  },
  delivery: {
    baseDeliveryFee: 30,
    perKmFee: 10,
    riderBasePay: 35,
    riderPerKmPay: 12,
    peakHourSurcharge: 10,
    autoAssignRiders: false,
    estimatedPrepTimeMins: 20,
  },
  commission: {
    defaultRestaurantCommission: 15,
    promotionalCommission: 10,
    settlementCycle: 'Sunday-Wednesday',
  },
  security: {
    twoFactorAuthRequired: false,
    sessionTimeoutMins: 120,
    passwordExpiryDays: 90,
    maxLoginAttempts: 5,
  },
};
