export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  count?: number;
  image: string;
  popular?: boolean;
  description?: string;
}

/** One selectable size / portion of a dish, e.g. 8", 10", 12" or Half / Full. */
export interface MenuItemVariant {
  id: string;
  label: string;
  price: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  price: number;
  description: string;
  image: string;
  category: string;
  popular?: boolean;
  rating?: number;
  dietary?: 'veg' | 'non-veg';
  spicy?: boolean;
  /** false = sold out (set by the restaurant). Missing = available. */
  available?: boolean;
  /** Regular price when the restaurant runs a sale on this dish (`price` is then the sale price). */
  originalPrice?: number;
  /** Preparation time in minutes (set by the restaurant). */
  prepTime?: number;
  /** Sizes / portions. When present, `price` is the cheapest size ("from" price). */
  variants?: MenuItemVariant[];
  /** Set only on cart items: the menu dish this cart line was created from. */
  baseItemId?: string;
  /** Set only on cart items: the chosen size label. */
  variantLabel?: string;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  logo: string;
  image: string;
  cuisine: string[];
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  deliveryTimeMinutes: number;
  deliveryFee: number;
  deliveryFeeFormatted: string;
  minimumOrder: number;
  minimumOrderFormatted: string;
  isOpen: boolean;
  status: 'open' | 'closed';
  /** Epoch ms. While set in the future the restaurant is temporarily paused; it reopens by itself after this time. */
  pausedUntil?: number;
  /** The weekly schedule the owner published. When set, the restaurant shows Closed outside these hours (Bangladesh time). */
  weeklyHours?: WeeklyOpeningHours[];
  /** Worked out on this device, never stored: what the owner switched (Open / Closed), before the schedule is applied. */
  manualOpen?: boolean;
  /** Worked out on this device, never stored: closed only because of the opening hours. */
  closedBySchedule?: boolean;
  /** Worked out on this device, never stored: e.g. "Opens today at 11:00 AM". */
  nextOpenText?: string;
  location: string;
  address: string;
  area: string;
  /** Exact map pin (set automatically from the address via Barikoi). */
  lat?: number;
  lng?: number;
  /** How far (km) this restaurant delivers. Falls back to the city's serviceRadiusKm. */
  deliveryRadiusKm?: number;
  /** Kitchen preparation time (minutes), set by the restaurant. The customer's delivery estimate is worked out from it. */
  prepTimeMinutes?: number;
  /** false = the restaurant switched doorstep delivery off (customers can look, but not order). Missing = on. */
  deliveryAvailable?: boolean;
  /** Packaging / pick-up note for the riders, written by the restaurant. */
  riderNotes?: string;
  /** True once the admin or the restaurant confirmed the pin on the map (an address-found pin is only a guess). */
  pinVerified?: boolean;
  featured?: boolean;
  priceRange: '৳' | '৳৳' | '৳৳৳';
  popularDishes: string[];
  categories: string[];
  offers?: string[];
  openingHours: string;
  phone: string;
  about: string;
  menu: MenuItem[];
}

export interface CartItem {
  item: MenuItem;
  restaurantId: string;
  restaurantName: string;
  restaurantDeliveryFee: number;
  quantity: number;
}

export interface Offer {
  id: string;
  title: string;
  code: string;
  badge: string;
  discount: string;
  type: 'percentage' | 'flat' | 'free_delivery';
  minOrder: number;
  description: string;
  validUntil: string;
  applicableTo: string;
  restaurantIds?: string[];
}

export interface FilterState {
  search: string;
  location: string;
  category: string;
  cuisines: string[];
  minRating: number;
  deliveryFilter: 'all' | 'free' | 'fast';
  priceRange: string[];
  openOnly: boolean;
  sortBy: 'recommended' | 'rating' | 'deliveryTime' | 'deliveryFee' | 'priceAsc' | 'priceDesc';
}

export interface UserPreferences {
  orderUpdates: boolean;
  offersPromotions: boolean;
  restaurantRecommendations: boolean;
  riderUpdates: boolean;
  language: 'English' | 'Bangla';
  currency: 'BDT (৳)';
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  preferences: UserPreferences;
  /** true when the mobile number was proved by SMS code (needed to place an order). Worked out from the login token, never stored. */
  phoneVerified?: boolean;
}

export interface Address {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  name: string;
  phone: string;
  area: string;
  address: string;
  instructions?: string;
  isDefault?: boolean;
  /** Map pin of the delivery spot (used for the delivery range check and the rider's map). */
  lat?: number;
  lng?: number;
}

export interface RiderInfo {
  id?: string;
  name: string;
  phone: string;
  rating: number;
  vehicle: string;
  photo?: string;
}

export interface Order {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantImage?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  status: 'received' | 'preparing' | 'picked_up' | 'on_the_way' | 'delivered' | 'cancelled';
  paymentMethod: 'cod' | 'online';
  deliveryAddress: {
    customerName: string;
    phone: string;
    address: string;
    area: string;
    instructions?: string;
  };
  rider?: RiderInfo;
  /** Timeline step: 0 placed, 1 accepted, 2 preparing, 3 picked up, 4 on the way, 5 delivered */
  stage?: number;
  /** Rider's live GPS position (only while the order is active) */
  riderLocation?: { lat: number; lng: number; updatedAt: number };
  /** The customer's review of the rider (set after delivery) */
  riderReview?: { rating: number; comment: string; createdAt: number };
  /** Real clock times of each step (from Firestore): confirmed, assigned, pickedUp, delivered, cancelled */
  timeline?: Record<string, string>;
  /** When the order was placed (ms) - used for the live ETA */
  createdAtMs?: number;
  cancelReason?: string;
  /** Exact map pins when the restaurant / customer have them (otherwise the area centre is used) */
  restaurantLoc?: { lat: number; lng: number };
  customerLoc?: { lat: number; lng: number };
  restaurantArea?: string;
  restaurantAddress?: string;
  restaurantPhone?: string;
  createdAt: string;
  estimatedDeliveryTime?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'order' | 'promo' | 'system';
  link?: string;
}

export interface Testimonial {
  id: string;
  name: string;
  area: string;
  rating: number;
  review: string;
  date: string;
  avatar?: string;
  isDemo?: boolean;
}

export interface PartnerApplication {
  restaurantName: string;
  ownerName: string;
  phone: string;
  email: string;
  area: string;
  cuisineType: string;
  estimatedDailyOrders?: string;
  hasOwnDelivery?: boolean;
  notes?: string;
}

export interface RiderApplication {
  fullName: string;
  phone: string;
  email: string; // required: the welcome e-mail with the rider's login is sent here after approval
  nidOrBirthCert: string;
  area: string;
  vehicleType: 'bicycle' | 'motorcycle' | 'scooter' | 'walking';
  hasDrivingLicense?: boolean;
  availability: 'full-time' | 'part-time' | 'weekends';
  experience?: string;
}

export interface OrderDetails extends Order {
  orderId: string;
  customerId?: string;
  promoCode?: string;
  customerName: string;
  phone: string;
  address: string;
  area: string;
  instructions?: string;
  customerLat?: number;
  customerLng?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// ==========================================
// PHASE 4: RESTAURANT PARTNER TYPES
// ==========================================

export type PartnerRestaurantStatus = 'open' | 'temporarily_closed' | 'closed';

export interface WeeklyOpeningHours {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  isOpen: boolean;
  slots: { open: string; close: string }[];
}

export interface PartnerDeliverySettings {
  isDeliveryAvailable: boolean;
  preparationTimeMinutes: number;
  minimumOrderAmount: number;
  deliveryRadiusKm: number;
  specialInstructions: string;
}

export interface PartnerRestaurant {
  id: string;
  name: string;
  ownerName: string;
  logo: string;
  coverImage: string;
  description: string;
  cuisine: string[];
  category: string;
  address: string;
  area: string;
  city: string;
  phone: string;
  email: string;
  rating: number;
  reviewCount: number;
  status: PartnerRestaurantStatus;
  temporaryCloseUntil?: string;
  /** Epoch ms when a temporary pause ends (0 / unset = none). */
  pausedUntil?: number;
  openingHours: WeeklyOpeningHours[];
  deliverySettings: PartnerDeliverySettings;
  tradeLicenseNumber?: string;
  yearsInOperation?: number;
  employeeCount?: number;
}

export interface PartnerMenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  category: string;
  image: string;
  price: number;
  discountPrice?: number;
  preparationTime: number;
  available: boolean;
  featured?: boolean;
}

export type RestaurantOrderStatus =
  | 'new'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'picked_up'
  | 'completed'
  | 'cancelled';

export interface RestaurantOrder {
  id: string;
  restaurantId: string;
  customer: {
    name: string;
    phone: string;
    area: string;
    address: string;
    instructions?: string;
  };
  items: {
    id: string;
    name: string;
    quantity: number;
    price: number;
    image: string;
    notes?: string;
  }[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod: 'cod' | 'online';
  status: RestaurantOrderStatus;
  createdAt: string;
  /** real placement time (ms) when the order carries one */
  createdAtMs?: number;
  estimatedDeliveryTime?: string;
  cancelReason?: string;
}

export interface PartnerReview {
  id: string;
  restaurantId: string;
  customerName: string;
  rating: number;
  comment: string;
  foodItem: string;
  createdAt: string;
  reply?: string;
}

export interface PartnerNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'order' | 'cancellation' | 'menu' | 'system' | 'announcement';
  link?: string;
}

export interface DailyAnalytics {
  date: string;
  day: string;
  orders: number;
  revenue: number;
}

export interface MultiStepPartnerApplication {
  // Step 1: Restaurant Info
  restaurantName: string;
  ownerName: string;
  phone: string;
  email: string;
  category: string;
  address: string;
  area: string;
  city: string;

  // Step 2: Business Info
  businessType: string;
  tradeLicenseNumber: string;
  businessDescription: string;
  employeeCount: string;
  yearsInOperation: string;

  // Step 3: Restaurant Details
  logoUrl?: string;
  coverImageUrl?: string;
  description: string;
  cuisines: string[];
  openingHoursSummary: string;
  averagePrepTime: string;

  // Step 4: Documents (real photos, compressed in the browser) and payout details
  tradeLicenseUploaded: boolean; // kept for older saved drafts; the photos below are what counts
  businessDocUploaded: boolean;
  supportingDocUploaded: boolean;
  nidNumber: string;
  logoImage: string; // data URL, '' = none
  menuImage: string;
  tradeLicenseImage: string;
  nidFrontImage: string;
  nidBackImage: string;
  payoutMethod: 'bkash' | 'nagad' | 'rocket' | 'bank';
  payoutHolder: string;
  payoutAccount: string;
  payoutBankName: string;
  payoutBranch: string;
}

// ==========================================
// PHASE 5: RIDER PARTNER TYPES
// ==========================================

export type RiderStatus =
  | 'online'
  | 'offline'
  | 'on_delivery'
  | 'busy'
  | 'temporarily_unavailable';

export type DeliveryStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'HEADING_TO_PICKUP'
  | 'ARRIVED_AT_RESTAURANT'
  | 'PICKED_UP'
  | 'HEADING_TO_CUSTOMER'
  | 'ARRIVED_AT_CUSTOMER'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface RiderProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  avatar: string;
  dateOfBirth?: string;
  address: string;
  area: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter' | 'other';
  vehicleModel: string;
  vehicleNumber: string;
  drivingLicenseNumber: string;
  serviceArea: string[];
  rating: number; // average of customer reviews, 0 = no reviews yet
  ratingCount?: number;
  completedDeliveries: number;
  joinedDate: string;
  status: RiderStatus;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  documents: {
    nidStatus: 'pending' | 'uploaded' | 'verified';
    drivingLicenseStatus: 'pending' | 'uploaded' | 'verified';
    vehicleRegistrationStatus: 'pending' | 'uploaded' | 'verified';
  };
}

export interface RiderDeliveryItem {
  name: string;
  quantity: number;
  price: number;
}

export interface RiderDelivery {
  id: string;
  orderId: string;
  restaurant: {
    id: string;
    name: string;
    address: string;
    area: string;
    phone: string;
    image: string;
  };
  customer: {
    name: string;
    phone: string;
    address: string;
    area: string;
    instructions?: string;
  };
  items: RiderDeliveryItem[];
  subtotal: number;
  total: number;
  paymentMethod: 'cod' | 'online';
  pickup: {
    lat: number;
    lng: number;
    name: string;
    address: string;
  };
  dropoff: {
    lat: number;
    lng: number;
    name: string;
    address: string;
  };
  distanceKm: number;
  estimatedTimeMinutes: number;
  earning: {
    base: number;
    distance: number;
    bonus: number;
    total: number;
  };
  status: DeliveryStatus;
  createdAt: string;
  acceptedAt?: string;
  deliveredAt?: string;
  countdownSeconds?: number;
}

export interface RiderEarningRecord {
  id: string;
  deliveryId: string;
  orderId: string;
  restaurantName: string;
  customerArea: string;
  base: number;
  distance: number;
  bonus: number;
  total: number;
  date: string;
  time: string;
}

export interface RiderNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  /** When it was created (ms). `time` is only the fallback text for older saved notifications. */
  at?: number;
  read: boolean;
  type: 'request' | 'delivery' | 'earnings' | 'system' | 'announcement';
  link?: string;
}

export interface MultiStepRiderApplication {
  // Step 1: Personal Information
  fullName: string;
  phone: string;
  email: string;
  nidNumber: string; // NID / smart card number: one application per NID
  dateOfBirth: string;
  address: string;
  area: string;

  // Step 2: Vehicle Information
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter' | 'other';
  vehicleModel: string;
  vehicleNumber: string;
  drivingLicenseNumber: string;

  // Step 3: Service Area
  selectedAreas: string[];

  // Step 4: Documents (Demo Mock)
  nidUploaded: boolean;
  licenseUploaded: boolean;
  regUploaded: boolean;

  // Step 5: Emergency Contact
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
}
