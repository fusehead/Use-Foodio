export type AdminRole = 
  | 'Super Admin' 
  | 'Operations Manager' 
  | 'Support Agent' 
  | 'Finance Manager' 
  | 'Content Manager';

export type AdminPermission = 
  | 'view' 
  | 'create' 
  | 'update' 
  | 'delete' 
  | 'approve' 
  | 'reject' 
  | 'suspend' 
  | 'assign' 
  | 'refund' 
  | 'settle' 
  | 'export';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  avatar?: string;
  phone: string;
  permissions: AdminPermission[];
  status: 'active' | 'suspended';
  lastLogin: string;
}

export type OrderLifecycleStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface AdminOrderCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  area: string;
}

export interface AdminOrderRestaurant {
  id: string;
  name: string;
  phone: string;
  address: string;
  area: string;
}

export interface AdminOrderRider {
  id: string;
  name: string;
  phone: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter';
  vehicleNumber?: string;
  rating: number;
}

export interface AdminOrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  total: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customer: AdminOrderCustomer;
  restaurant: AdminOrderRestaurant;
  rider?: AdminOrderRider;
  items: AdminOrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: 'COD' | 'bKash' | 'Nagad' | 'Card';
  /** Pending = cash not collected yet · Paid = cash collected on delivery / online payment received · Cancelled = order cancelled, no money moved */
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded' | 'Cancelled';
  status: OrderLifecycleStatus;
  createdAt: string;
  /** City (district) of the order, saved by the customer app. Older orders get it from the delivery area. */
  cityId?: string;
  /** Real order time (epoch ms) from Firestore; used for daily / weekly income and order charts. */
  createdAtMs?: number;
  /** True once the restaurant finished the order (restaurantStatus === 'completed'): only then it counts as earned money. */
  completed?: boolean;
  /** Promo code used on this order (every promo is paid by Foodio). */
  promoCode?: string;
  estimatedDeliveryTime?: string;
  deliveryAddress: string;
  notes?: string;
  customerLat?: number;
  customerLng?: number;
  /** set when the order was cancelled (by the restaurant, or automatically when it did not answer in time) */
  cancelReason?: string;
  autoCancelled?: boolean;
  /** online-paid order that was cancelled: the money still has to be returned by hand */
  refundDue?: boolean;
  /** filled when the admin records a refund (money returned to the customer) */
  refundAmount?: number;
  refundMethod?: string;
  refundReason?: string;
  refundReference?: string;
  refundedAt?: number;
  refundedBy?: string;
  cancelledAtMs?: number;
  timeline: {
    placed: string;
    accepted?: string;
    preparing?: string;
    ready?: string;
    assigned?: string;
    pickedUp?: string;
    delivered?: string;
    cancelled?: string;
    cancellationReason?: string;
  };
}

export interface AdminRestaurant {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  area: string;
  address: string;
  cuisine: string[];
  rating: number;
  reviewsCount: number;
  totalOrders: number;
  totalRevenue: number;
  commissionRate: number;
  status: 'Active' | 'Pending' | 'Suspended' | 'Closed';
  verificationStatus: 'Verified' | 'Pending' | 'Under Review' | 'Rejected' | 'Suspended';
  joinedDate: string;
  openingHours: string;
  image: string;
  logo?: string;
  payoutMethod: string;
  payoutAccount: string;
  rejectionReason?: string;
}

export interface RestaurantApplication {
  id: string;
  restaurantName: string;
  ownerName: string;
  phone: string;
  email: string;
  area: string;
  address: string;
  cuisine: string[];
  tradeLicenseNumber: string;
  nidNumber: string;
  bankAccount: string;
  submittedAt: string;
  documents: {
    tradeLicense: boolean;
    nid: boolean;
    menuCard: boolean;
    taxCertificate: boolean;
  };
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected';
  notes?: string;
  rejectionReason?: string;
  /** Payout details the restaurant wrote on the application. */
  payoutMethod?: string;
  payoutHolder?: string;
  payoutAccount?: string;
  payoutBankName?: string;
  payoutBranch?: string;
  /** How many document photos were sent with the application (the photos themselves are loaded on demand). */
  docsCount?: number;
}

export interface AdminRider {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter';
  vehicleModel: string;
  vehicleNumber: string;
  drivingLicenseNumber: string;
  serviceArea: string[];
  rating: number; // average of customer reviews, 0 = no reviews yet
  ratingCount?: number;
  completedDeliveries: number;
  status: 'Online' | 'Offline' | 'On Delivery' | 'Suspended' | 'Pending Verification';
  verificationStatus: 'Verified' | 'Pending' | 'Rejected';
  avatar?: string; // rider's own uploaded photo
  walletBalance: number;
  totalEarned: number;
  joinedDate: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  rejectionReason?: string;
  /** live GPS from the rider app */
  lat?: number;
  lng?: number;
}

export interface RiderApplication {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter';
  vehicleModel: string;
  vehicleNumber: string;
  drivingLicenseNumber: string;
  serviceArea: string[];
  submittedAt: string;
  documents: {
    nid: boolean;
    license: boolean;
    vehicleRegistration: boolean;
  };
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  // Extra details the rider gave on the application form (saved in Firestore: riderApplications)
  area?: string;
  address?: string;
  dateOfBirth?: string;
  nidNumber?: string;
  emergencyName?: string;
  emergencyRelationship?: string;
  emergencyPhone?: string;
  availability?: string;
  source?: string;
}

export interface AdminCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  area: string;
  address: string;
  totalOrders: number;
  totalSpend: number;
  joinedDate: string;
  status: 'Active' | 'Inactive' | 'Suspended';
  rating: number;
  favoriteRestaurantsCount: number;
  savedAddressesCount: number;
  // from the customer's cloud profile (Firestore users/{uid})
  signupMethod?: 'email' | 'google';
  lastLoginAt?: number;
  savedAddresses?: { label: string; name: string; phone: string; area: string; address: string; isDefault?: boolean }[];
}

export interface AdminDelivery {
  id: string;
  deliveryNumber: string;
  orderId: string;
  restaurantName: string;
  restaurantAddress: string;
  customerName: string;
  customerAddress: string;
  customerArea: string;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  distanceKm: number;
  estimatedMinutes: number;
  status: 'REQUESTED' | 'ASSIGNED' | 'HEADING_TO_PICKUP' | 'ARRIVED_AT_RESTAURANT' | 'PICKED_UP' | 'HEADING_TO_CUSTOMER' | 'ARRIVED_AT_CUSTOMER' | 'DELIVERED' | 'CANCELLED';
  healthStatus: 'On Time' | 'Delayed' | 'Problem';
  riderPayout: number;
  paymentMethod: 'COD' | 'Online';
  codAmount: number;
  createdAt: string;
  updatedAt: string;
  coordinates: {
    restaurant: { lat: number; lng: number };
    rider?: { lat: number; lng: number };
    customer: { lat: number; lng: number };
  };
}

export interface AdminPayment {
  id: string;
  paymentNumber: string;
  orderId: string;
  customerName: string;
  amount: number;
  method: 'Cash on Delivery' | 'bKash' | 'Nagad' | 'Card';
  status: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  transactionId?: string;
  date: string;
  time: string;
}

export interface AdminSettlement {
  id: string;
  settlementNumber: string;
  entityType: 'Restaurant' | 'Rider';
  entityId: string;
  entityName: string;
  periodStart: string;
  periodEnd: string;
  grossAmount: number;
  commission: number;
  adjustment: number;
  netAmount: number;
  paymentMethod: 'bKash' | 'Bank Transfer' | 'Nagad';
  accountDetails: string;
  status: 'Pending' | 'Processing' | 'Completed' | 'Failed';
  processedAt?: string;
  referenceNumber?: string;
}

export interface AdminReview {
  id: string;
  customerName: string;
  restaurantId: string;
  restaurantName: string;
  orderId: string;
  rating: number;
  comment: string;
  date: string;
  status: 'Published' | 'Hidden' | 'Flagged';
  likes: number;
}

export interface AdminOffer {
  id: string;
  title: string;
  code: string;
  discountType: 'Percentage' | 'Fixed Amount' | 'Free Delivery';
  discountAmount: number;
  minOrder: number;
  maxDiscount?: number;
  restaurantId?: string; // null = platform-wide
  restaurantName?: string;
  startDate: string;
  endDate: string;
  usageCount: number;
  usageLimit: number;
  status: 'Active' | 'Scheduled' | 'Paused' | 'Expired';
  listed?: boolean; // shown on the customers' Offers screen
}

export interface AdminCategory {
  id: string;
  name: string;
  banglaName: string;
  icon: string;
  restaurantsCount: number;
  itemsCount: number;
  isActive: boolean;
  displayOrder: number;
}

export interface AdminServiceArea {
  id: string;
  name: string;
  bengaliName: string;
  subDistricts: string[];
  restaurantsCount: number;
  ridersCount: number;
  activeOrders: number;
  deliveryAvailable: boolean;
  status: 'Operational' | 'Limited' | 'Suspended';
}

export interface AdminPlatformNotification {
  id: string;
  title: string;
  message: string;
  recipientType: 'All Customers' | 'Restaurants' | 'Riders' | 'Specific Restaurant' | 'Specific Rider' | 'Specific Customer';
  recipientId?: string;
  recipientName?: string;
  link?: string; // in-app page opened when the push is tapped
  type: 'announcement' | 'alert' | 'promotional' | 'maintenance';
  scheduledFor: string;
  sentAt?: string;
  status: 'Draft' | 'Scheduled' | 'Sent' | 'Cancelled';
}

export interface AdminActivityLog {
  id: string;
  timestamp: string;
  adminName: string;
  adminRole: AdminRole;
  action: string;
  entityType: 'Order' | 'Restaurant' | 'Rider' | 'Customer' | 'Settlement' | 'Offer' | 'Category' | 'Settings';
  entityId: string;
  entityName: string;
  details: string;
  ipAddress?: string;
}

export interface AdminPlatformSettings {
  general: {
    platformName: string;
    supportPhone: string;
    supportEmail: string;
    supportAddress: string;
    emergencyHotline: string;
    maintenanceMode: boolean;
  };
  orders: {
    minimumOrderAmount: number;
    maxDeliveryDistanceKm: number;
    orderAcceptanceTimeoutMins: number;
    allowCustomerCancellationBeforeMins: number;
    taxPercentage: number;
  };
  delivery: {
    baseDeliveryFee: number;
    perKmFee: number;
    riderBasePay: number;
    riderPerKmPay: number;
    peakHourSurcharge: number;
    autoAssignRiders: boolean;
    estimatedPrepTimeMins: number;
  };
  commission: {
    defaultRestaurantCommission: number;
    promotionalCommission: number;
    settlementCycle: 'Sunday-Wednesday' | 'Weekly-Monday' | 'Monthly';
  };
  security: {
    twoFactorAuthRequired: boolean;
    sessionTimeoutMins: number;
    passwordExpiryDays: number;
    maxLoginAttempts: number;
  };
}
