/**
 * Admin statistics computed ONLY from real orders (Firestore `orders` collection).
 * No demo numbers: with zero orders every figure is 0.
 */
import { AdminOrder, OrderLifecycleStatus } from '../types/admin';
import { orderLedger } from './ledger';
import { districtOf } from '../data/bangladeshLocations';

// ---------------------------------------------------------------------------
// Firestore order document -> AdminOrder
// ---------------------------------------------------------------------------
function deriveStatus(d: any): OrderLifecycleStatus {
  const rs = d.restaurantStatus as string | undefined;
  const ds = d.deliveryStatus as string | undefined;

  if (rs === 'cancelled' || d.status === 'CANCELLED') return 'CANCELLED';
  if (ds === 'DELIVERED' || rs === 'completed' || d.status === 'DELIVERED') return 'DELIVERED';
  if (ds === 'PICKED_UP' || ds === 'HEADING_TO_CUSTOMER' || ds === 'ARRIVED_AT_CUSTOMER') return 'PICKED_UP';
  if (ds === 'ACCEPTED' || d.status === 'ASSIGNED') return 'ASSIGNED';
  if (rs === 'ready') return 'READY_FOR_PICKUP';
  if (rs === 'preparing') return 'PREPARING';
  if (rs === 'accepted') return 'CONFIRMED';
  return (d.status as OrderLifecycleStatus) || 'PENDING';
}

export function docToAdminOrder(d: any): AdminOrder {
  const id = d.id || d.orderId;
  const addr = d.deliveryAddress || {};
  const isOnline = d.paymentMethod === 'online' || d.paymentMethod === 'bKash';
  const total = Number(d.total) || 0;
  const lifecycle = deriveStatus(d);

  // Payment status = what really happened to the money. Cash on delivery is collected by the rider when the order is delivered
  // (nothing in the database changes at that moment, so it is worked out from the order's state). A cancelled order moved no money.
  let paymentStatus: AdminOrder['paymentStatus'];
  if (d.paymentStatus === 'Refunded') paymentStatus = 'Refunded';
  else if (lifecycle === 'CANCELLED') paymentStatus = isOnline && d.paymentStatus === 'Paid' ? 'Paid' : 'Cancelled'; // online + cancelled = refund due (money is still held)
  else if (isOnline) paymentStatus = d.paymentStatus || 'Paid';
  else paymentStatus = lifecycle === 'DELIVERED' ? 'Paid' : 'Pending';

  return {
    id,
    orderNumber: d.orderNumber || id,
    customer: {
      id: d.customerId || d.userId || `CUST-${id}`,
      name: d.customerName || addr.customerName || 'Customer',
      phone: d.phone || addr.phone || '',
      email: d.email || '',
      address: d.address || addr.address || '',
      area: d.area || addr.area || '',
    },
    restaurant: {
      id: d.restaurantId || '',
      name: d.restaurantName || 'Restaurant',
      phone: d.restaurantPhone || '',
      address: d.restaurantAddress || '',
      area: d.restaurantArea || d.area || '',
    },
    rider: d.rider
      ? {
          id: d.rider.id || d.riderId || '',
          name: d.rider.name || 'Rider',
          phone: d.rider.phone || '',
          vehicleType: d.rider.vehicleType || 'motorcycle',
          vehicleNumber: d.rider.vehicleNumber,
          rating: d.rider.rating || 0,
        }
      : undefined,
    items: (d.items || []).map((it: any) => {
      const price = Number(it.item?.price ?? it.price ?? 0);
      const quantity = Number(it.quantity || 1);
      return {
        id: it.item?.id || it.id || 'item',
        name: it.item?.name || it.name || 'Dish',
        quantity,
        price,
        total: price * quantity,
      };
    }),
    subtotal: Number(d.subtotal) || total,
    deliveryFee: Number(d.deliveryFee) || 0,
    discount: Number(d.discount) || 0,
    total,
    paymentMethod: isOnline ? 'bKash' : 'COD',
    paymentStatus,
    status: lifecycle,
    createdAt: d.createdAt || '',
    createdAtMs: typeof d.createdAtMs === 'number' ? d.createdAtMs : undefined,
    cityId: d.cityId || districtOf(d.area || addr.area || ''),
    completed: d.restaurantStatus === 'completed',
    promoCode: d.promoCode || '',
    estimatedDeliveryTime: '25-35 min',
    deliveryAddress: [d.address || addr.address, d.area || addr.area].filter(Boolean).join(', '),
    notes: d.instructions || addr.instructions || undefined,
    customerLat: typeof d.customerLat === 'number' ? d.customerLat : undefined,
    customerLng: typeof d.customerLng === 'number' ? d.customerLng : undefined,
    cancelReason: typeof d.cancelReason === 'string' ? d.cancelReason : undefined,
    autoCancelled: d.autoCancelled === true,
    refundDue: d.refundDue === true,
    refundAmount: typeof d.refundAmount === 'number' ? d.refundAmount : undefined,
    refundMethod: typeof d.refundMethod === 'string' ? d.refundMethod : undefined,
    refundReason: typeof d.refundReason === 'string' ? d.refundReason : undefined,
    refundReference: typeof d.refundReference === 'string' ? d.refundReference : undefined,
    refundedAt: typeof d.refundedAt === 'number' ? d.refundedAt : undefined,
    refundedBy: typeof d.refundedBy === 'string' ? d.refundedBy : undefined,
    cancelledAtMs: typeof d.cancelledAt === 'number' ? d.cancelledAt : undefined,
    timeline: { placed: d.createdAt || '', ...(d.timeline || {}) },
  };
}

// ---------------------------------------------------------------------------
// Money split for ONE order  (the formula itself lives in services/ledger.ts)
// ---------------------------------------------------------------------------
export interface OrderMoney {
  gross: number; // what the customer paid
  foodSales: number; // food value before any promo
  commission: number; // Foodio's cut of the food value
  restaurantPayable: number; // food value minus commission (a promo never reduces this)
  promoCost: number; // the promo discount - paid by Foodio
  platformNet: number; // commission - promoCost
  riderPayable: number; // what the rider is really paid for this order (fixed rate), 0 until the rider completes it
}

export function orderMoney(o: AdminOrder, commissionPct: number, riderPay?: Record<string, number>): OrderMoney {
  const l = orderLedger(o, commissionPct);
  return {
    gross: l.customerPaid,
    foodSales: l.foodSales,
    commission: l.commission,
    restaurantPayable: l.restaurantPayable,
    promoCost: l.promoCost,
    platformNet: l.platformNet,
    // Riders get a fixed amount per delivery (not the customer's delivery fee). Without the rider records, fall back to the fee.
    riderPayable: riderPay ? riderPay[o.id] || 0 : l.deliveryFee,
  };
}

// ---------------------------------------------------------------------------
// Aggregates
// ---------------------------------------------------------------------------
const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export interface DayOrderStat {
  day: string;
  total: number;
  completed: number;
  cancelled: number;
  pending: number;
}
export interface DayRevenueStat {
  day: string;
  gross: number;
  foodSales: number;
  commission: number;
  promoCost: number;
  platformNet: number;
  restaurantPayable: number;
  riderPayable: number;
}

/** Only orders the restaurant has completed count as money (cancelled and in-progress orders do not). */
const isEarned = (o: AdminOrder) => o.completed === true;

/**
 * @param rateFor commission % of a restaurant (by restaurant id) - use useRateResolver().rateFor so every screen agrees.
 */
export function computeAdminStats(orders: AdminOrder[], rateFor: (restaurantId: string) => number, days = 7, riderPay?: Record<string, number>) {
  const todayStart = startOfDay(Date.now());
  const DAY = 24 * 60 * 60 * 1000;

  const orderDays: DayOrderStat[] = [];
  const revenueDays: DayRevenueStat[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const start = todayStart - i * DAY;
    const label =
      i === 0 ? 'Today' : new Date(start).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
    orderDays.push({ day: label, total: 0, completed: 0, cancelled: 0, pending: 0 });
    revenueDays.push({
      day: label,
      gross: 0,
      foodSales: 0,
      commission: 0,
      promoCost: 0,
      platformNet: 0,
      restaurantPayable: 0,
      riderPayable: 0,
    });
  }

  let todayOrders = 0;
  let todayRevenue = 0;
  let allTimeGross = 0;
  let allTimeCommission = 0;
  let allTimePromoCost = 0;

  orders.forEach(o => {
    const money = orderMoney(o, rateFor(o.restaurant.id), riderPay);
    if (isEarned(o)) {
      allTimeGross += money.gross;
      allTimeCommission += money.commission;
      allTimePromoCost += money.promoCost;
    }
    if (typeof o.createdAtMs !== 'number') return; // old orders without a real time stay out of the charts

    const idx = days - 1 - Math.floor((todayStart - startOfDay(o.createdAtMs)) / DAY);
    if (idx < 0 || idx >= days) return;

    const od = orderDays[idx];
    od.total += 1;
    if (o.status === 'DELIVERED') od.completed += 1;
    else if (o.status === 'CANCELLED') od.cancelled += 1;
    else od.pending += 1;

    if (isEarned(o)) {
      const rd = revenueDays[idx];
      rd.gross += money.gross;
      rd.foodSales += money.foodSales;
      rd.commission += money.commission;
      rd.promoCost += money.promoCost;
      rd.platformNet += money.platformNet;
      rd.restaurantPayable += money.restaurantPayable;
      rd.riderPayable += money.riderPayable;
      if (idx === days - 1) todayRevenue += money.gross;
    }

    if (idx === days - 1) todayOrders += 1;
  });

  const sum = <T,>(arr: T[], f: (x: T) => number) => arr.reduce((s, x) => s + f(x), 0);

  return {
    orderDays,
    revenueDays,
    todayOrders,
    todayRevenue,
    allTimeGross,
    allTimeCommission,
    allTimePromoCost,
    allTimeNetCommission: allTimeCommission - allTimePromoCost,
    weekOrders: sum(orderDays, d => d.total),
    weekGross: sum(revenueDays, d => d.gross),
    weekFoodSales: sum(revenueDays, d => d.foodSales),
    weekCommission: sum(revenueDays, d => d.commission),
    weekPromoCost: sum(revenueDays, d => d.promoCost),
    weekNetCommission: sum(revenueDays, d => d.platformNet),
    weekRestaurantPayable: sum(revenueDays, d => d.restaurantPayable),
    weekRiderPayable: sum(revenueDays, d => d.riderPayable),
  };
}
