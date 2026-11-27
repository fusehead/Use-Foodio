/**
 * ONE money formula for every screen (Admin Dashboard / Reports / Settlements / Platform Revenue,
 * restaurant earnings and payouts). Nothing else should calculate commission on its own.
 *
 * Per completed order:
 *   foodSales         = subtotal                       (food value, before any promo)
 *   commission        = foodSales x commission %       (the restaurant's % from Admin -> Platform Revenue)
 *   restaurantPayable = foodSales - commission         (a promo NEVER reduces what the restaurant earns)
 *   promoCost         = discount                       (every promo is paid by Foodio; for FREEDEL the
 *                                                       discount is the delivery fee)
 *   platformNet       = commission - promoCost         (Foodio's real commission after promos; can be < 0)
 *   customerPaid      = total                          (subtotal + delivery fee - discount)
 *
 * Example: food 500, 15%, FEAST100 (100 off), delivery 50 -> customer pays 450, restaurant gets 425,
 * commission 75, promo cost 100, platform net -25.
 */

export interface OrderLedger {
  rate: number;
  foodSales: number;
  commission: number;
  restaurantPayable: number;
  promoCode: string;
  promoCost: number;
  platformNet: number;
  deliveryFee: number;
  customerPaid: number;
}

const num = (v: any): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Only orders the restaurant finished count as earned money. */
export const isCompletedOrder = (o: any): boolean => o?.restaurantStatus === 'completed';

/** An order's own saved % if it carries one, otherwise the restaurant's current rate. */
export function rateForOrder(o: any, fallbackRate: number): number {
  const saved = o?.commissionRate;
  if (typeof saved === 'number' && Number.isFinite(saved) && saved >= 0 && saved < 100) return saved;
  return fallbackRate;
}

export function orderLedger(o: any, fallbackRate: number): OrderLedger {
  const rate = rateForOrder(o, fallbackRate);
  const foodSales = Math.max(0, num(o?.subtotal));
  const commission = Math.round((foodSales * rate) / 100);
  const promoCost = Math.max(0, num(o?.discount));
  return {
    rate,
    foodSales,
    commission,
    restaurantPayable: foodSales - commission,
    promoCode: String(o?.promoCode || ''),
    promoCost,
    platformNet: commission - promoCost,
    deliveryFee: Math.max(0, num(o?.deliveryFee)),
    customerPaid: num(o?.total),
  };
}

/** Sum of what a restaurant has earned from completed orders (each order uses its own saved rate). */
export function sumRestaurantPayable(orders: any[], fallbackRate: number): number {
  return orders
    .filter(isCompletedOrder)
    .reduce((s, o) => s + orderLedger(o, fallbackRate).restaurantPayable, 0);
}
