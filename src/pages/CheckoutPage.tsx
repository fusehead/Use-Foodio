import { getPlatformPublic } from '../services/platformStore';
import { OrderSuccess } from '../components/order/OrderSuccess';
import React, { useState, useEffect } from 'react';
import { IS_APP } from '../appMode';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { FoodioAPI, newOrderId } from '../services/api';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { findPromo, hasUsedPromo, isPromoExhausted, claimPromo, releasePromo, validatePromo, promoDiscount } from '../services/promos';
import { OrderDetails, Order } from '../types';
import { DistrictOptions } from '../components/common/DistrictOptions';
import { AddressPinPicker } from '../components/maps/AddressPinPicker';
import { checkDeliveryRange } from '../services/delivery';
import { useCityStates, isCityOpen } from '../services/serviceAreas';
import { isLaunchDistrict, LAUNCH_CITIES } from '../data/bangladeshLocations';
import type { LatLng } from '../services/nearby';
import {
  MapPin,
  Phone,
  User,
  ShoppingBag,
  Bike,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Banknote,
  ChevronRight,
  Store,
  Bookmark,
} from 'lucide-react';

// Online payment (bKash / Nagad / Cards) has no gateway connected yet, so it is hidden: Cash on Delivery only.
// Set to true again only after a real payment gateway is wired into checkout.
const ONLINE_PAYMENT_ENABLED = false;

export const CheckoutPage: React.FC = () => {
  const {
    cartItems,
    currentRestaurantName,
    subtotal,
    deliveryFee,
    total,
    clearCart,
    syncCartWithMenu,
  } = useCart();
  const { selectedLocation, availableLocations } = useLocation();
  const { user, addresses, addOrder } = useAuth();
  const navigate = useNavigate();

  // Find default address if available
  const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];

  // Form State
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(defaultAddr?.address || '');
  const [area, setArea] = useState(defaultAddr?.area || selectedLocation || LAUNCH_CITIES[0]?.district || '');
  const [pin, setPin] = useState<LatLng | null>(
    typeof defaultAddr?.lat === 'number' && typeof defaultAddr?.lng === 'number'
      ? { lat: defaultAddr.lat, lng: defaultAddr.lng }
      : null
  );
  const [instructions, setInstructions] = useState(defaultAddr?.instructions || 'Please call upon arrival at the gate.');
  const [paymentMethodRaw, setPaymentMethod] = useState<'cod' | 'online'>('cod');
  const paymentMethod: 'cod' | 'online' = ONLINE_PAYMENT_ENABLED ? paymentMethodRaw : 'cod';
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [promoApplied, setPromoApplied] = useState(false);

  // Sync if user updates
  useEffect(() => {
    if (user && !customerName) {
      setCustomerName(user.name);
      setPhone(user.phone);
    }
  }, [user]);

  // Submission & Confirmation State
  const [loading, setLoading] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDetails | null>(null);

  const finalTotal = Math.max(0, total - discount);

  const handleSelectSavedAddress = (addr: typeof addresses[0]) => {
    setAddress(addr.address);
    setArea(addr.area);
    setPin(typeof addr.lat === 'number' && typeof addr.lng === 'number' ? { lat: addr.lat, lng: addr.lng } : null);
    if (addr.phone) setPhone(addr.phone);
    if (addr.instructions) setInstructions(addr.instructions);
  };

  const [appliedCode, setAppliedCode] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);

  const resetPromo = () => {
    setDiscount(0);
    setPromoApplied(false);
    setAppliedCode('');
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoMsg('');
    const raw = promoCode.trim();
    if (!raw) return;
    if (!user) {
      setPromoMsg('Please log in to use a coupon.');
      return;
    }
    setPromoBusy(true);
    try {
      const promo = await findPromo(raw);
      if (!promo) {
        resetPromo();
        setPromoMsg('Invalid coupon code.');
        return;
      }
      const problem = validatePromo(promo, {
        subtotal,
        restaurantId: cartItems[0]?.restaurantId,
        restaurantName: currentRestaurantName || undefined,
      });
      if (problem) {
        resetPromo();
        setPromoMsg(problem);
        return;
      }
      if (await isPromoExhausted(promo)) {
        resetPromo();
        setPromoMsg('Sorry, this coupon has been fully claimed.');
        return;
      }
      if (await hasUsedPromo(user.id, promo.code)) {
        resetPromo();
        setPromoMsg('You have already used this coupon. Each coupon can be used once per customer.');
        return;
      }
      setDiscount(promoDiscount(promo, subtotal, deliveryFee));
      setAppliedCode(promo.code);
      setPromoApplied(true);
    } finally {
      setPromoBusy(false);
    }
  };

  // Is the restaurant in the cart open right now? (updates live when the restaurant opens / closes)
  const [restaurantClosed, setRestaurantClosed] = useState(false);
  useEffect(() => {
    const check = () => {
      const rid = cartItems[0]?.restaurantId;
      const r = rid ? getStoredRestaurants().find(x => x.id === rid || x.slug === rid) : undefined;
      setRestaurantClosed(!!r && !r.isOpen);
    };
    check();
    window.addEventListener('foodio_restaurants_updated', check);
    return () => window.removeEventListener('foodio_restaurants_updated', check);
  }, [cartItems]);

  // Prices / delivery fee must match the restaurant's CURRENT menu (a cart or an "Order again" can hold old prices).
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  useEffect(() => {
    const run = () => {
      const r = syncCartWithMenu();
      if (r.changed) {
        // the coupon amount was worked out from the old prices, so it must be applied again
        resetPromo();
        setPromoMsg('');
        setCartNotice(
          r.removed > 0
            ? "The restaurant's menu changed: some dishes are no longer available and were removed, and prices were updated. Please check your order and re-apply your coupon."
            : 'The restaurant updated its prices or delivery fee. Your order was refreshed to the latest prices. Please check the total and re-apply your coupon.'
        );
      }
    };
    run();
    window.addEventListener('foodio_restaurants_updated', run);
    return () => window.removeEventListener('foodio_restaurants_updated', run);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartItems]);

  // Delivery range: is the customer's pin inside this restaurant's delivery radius?
  const cartRestaurant = (() => {
    const rid = cartItems[0]?.restaurantId;
    return rid ? getStoredRestaurants().find(x => x.id === rid || x.slug === rid) : undefined;
  })();
  const range = checkDeliveryRange(cartRestaurant, pin);
  const outsideLaunchCity = !isLaunchDistrict(area);
  // The admin can pause a city (Admin -> Service Areas). Checked for the customer's city AND the restaurant's city.
  const cityStates = useCityStates();
  const pausedCity = !outsideLaunchCity
    ? !isCityOpen(area, cityStates)
      ? area
      : cartRestaurant && !isCityOpen(cartRestaurant.location || cartRestaurant.area, cityStates)
      ? cartRestaurant.location || cartRestaurant.area
      : ''
    : '';
  const rangeBlocked = outsideLaunchCity || !!pausedCity || range.status === 'too_far' || range.status === 'need_pin';
  const orderBlocked = restaurantClosed || rangeBlocked;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderBlocked) return;
    if (!customerName || !phone || !address || cartItems.length === 0) return;
    // Last look at the live menu: if anything changed, show the new total and let the customer confirm again.
    if (syncCartWithMenu().changed) {
      setPlaceError('Prices or delivery fee just changed at this restaurant. We updated your order: please check the new total and press Place Order again.');
      return;
    }
    const orderRestaurantId = cartItems[0]?.restaurantId;
    if (!orderRestaurantId || !area) {
      setPlaceError('Something is missing in your order (restaurant or delivery area). Please go back to the restaurant and add your items again.');
      return;
    }

    // Minimum order amount set by the admin (Settings -> Orders)
    const restaurantMin = cartRestaurant?.minimumOrder || 0;
    const minOrder = Math.max(getPlatformPublic().minimumOrderAmount, restaurantMin);
    if (minOrder > 0 && subtotal < minOrder) {
      setPlaceError(`The minimum order at this restaurant is ৳${minOrder}. Please add items worth ৳${Math.ceil(minOrder - subtotal)} more.`);
      return;
    }

    setLoading(true);
    setPlaceError(null);
    let claimedCode = '';
    try {
      const demoId = newOrderId();

      // One use per customer: reserve the coupon first (the database refuses a second use).
      // If the order then fails, the coupon is given back (see releasePromo below).
      if (promoApplied && appliedCode) {
        try {
          await claimPromo(user?.id || '', appliedCode, demoId);
          claimedCode = appliedCode;
        } catch (err: any) {
          resetPromo();
          setPromoMsg(
            err?.message === 'PROMO_ALREADY_USED'
              ? 'You have already used this coupon, so it was removed. Your order was NOT placed - please check the total and place it again.'
              : err?.message === 'PROMO_LIMIT_REACHED'
                ? 'Sorry, this coupon was just fully claimed, so it was removed. Your order was NOT placed - please check the total and place it again.'
                : 'Could not verify the coupon. Please try again.'
          );
          return;
        }
      }
      const deliveryInfo = {
        customerName,
        phone,
        address,
        area,
        instructions,
      };

      const res = await FoodioAPI.placeDemoOrder({
        id: demoId,
        restaurantId: orderRestaurantId,
        restaurantName: currentRestaurantName || 'Restaurant',
        restaurantImage: cartItems[0]?.item.image || 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80',
        deliveryAddress: deliveryInfo,
        customerName,
        customerId: user?.id || '',
        ...(pin ? { customerLat: pin.lat, customerLng: pin.lng } : {}),
        phone,
        address,
        area,
        instructions,
        items: cartItems,
        subtotal,
        deliveryFee,
        discount,
        promoCode: promoApplied ? appliedCode : '',
        total: finalTotal,
        paymentMethod,
      });

      if (res.success && res.data) {
        // Also persist order into AuthContext for live tracking & history
        const newOrder: Order = {
          id: res.data.orderId,
          restaurantId: orderRestaurantId,
          restaurantName: currentRestaurantName || 'Restaurant',
          restaurantImage: cartItems[0]?.item.image || 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80',
          items: [...cartItems],
          subtotal,
          deliveryFee,
          discount,
          total: finalTotal,
          status: 'preparing',
          paymentMethod,
          deliveryAddress: {
            customerName,
            phone,
            address,
            area,
            instructions,
          },
          createdAt: 'Just now',
          estimatedDeliveryTime: '25-35 min',
        };
        addOrder(newOrder);

        setConfirmedOrder(res.data);
        clearCart();
      } else {
        if (claimedCode) await releasePromo(user?.id || '', claimedCode);
        setPlaceError(res.message || 'Could not place the order. Please try again.');
      }
    } catch (err) {
      console.error('Place order failed:', err);
      if (claimedCode) await releasePromo(user?.id || '', claimedCode);
      setPlaceError('Could not place the order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Order confirmed: animated success screen
  if (confirmedOrder) {
    return (
      <OrderSuccess
        data={{
          ...confirmedOrder,
          restaurantName: confirmedOrder.restaurantName || currentRestaurantName || 'Restaurant',
        }}
        onTrack={() => navigate(`/account/orders/${confirmedOrder.orderId}/track`)}
        onDetails={() => navigate(`/account/orders/${confirmedOrder.orderId}`)}
        onHome={() => navigate('/')}
      />
    );
  }

  // If cart is empty, show empty state
  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-neutral-50/50 pt-28 pb-20 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border border-neutral-200 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-orange-50 text-[#FF3B14] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-neutral-900">Your cart is empty</h2>
          <p className="text-xs text-neutral-500">
            Please add dishes from a restaurant before heading to checkout.
          </p>
          <div className="pt-2">
            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => navigate('/restaurants')}
            >
              Explore Restaurants
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-neutral-50/50 pt-20 ${IS_APP ? 'pb-44' : 'pb-24'}`}>
      {/* Breadcrumb Navigation */}
      <div className={`bg-white border-b border-neutral-100 py-3 ${IS_APP ? 'hidden' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
            <Link to="/" className="hover:text-neutral-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <Link to="/restaurants" className="hover:text-neutral-900 transition-colors">
              Restaurants
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-semibold">Checkout</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="py-4">
          <h1 className={`text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight ${IS_APP ? 'hidden' : ''}`}>
            Checkout & Delivery
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Ordering from <strong className="text-neutral-800">{currentRestaurantName}</strong>
          </p>
        </div>

        {restaurantClosed && (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-semibold text-amber-800">
            {currentRestaurantName} is closed for orders right now. Please try again a little later, or order from another restaurant.
          </div>
        )}

        <form id="checkout-form" onSubmit={handlePlaceOrder} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Delivery Details & Payment (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Address Card */}
            <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#FF3B14]" />
                  <h3 className="font-bold text-base text-neutral-900">
                    1. Delivery Address (Bangladesh)
                  </h3>
                </div>
                {addresses.length > 0 && (
                  <span className="text-xs text-neutral-400 font-medium">
                    Saved Addresses Available
                  </span>
                )}
              </div>

              {/* Saved Address Quick Select */}
              {addresses.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-neutral-600 flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-[#FF3B14]" />
                    <span>Quick Select From Saved Addresses:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {addresses.map(addr => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          address === addr.address
                            ? 'bg-orange-50 border-[#FF3B14] text-[#FF3B14] shadow-xs'
                            : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        <span>{addr.label}: {addr.area}</span>
                        {addr.isDefault && (
                          <span className="text-[10px] bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded font-medium">Default</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Your Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Phone Number (for rider SMS / call) *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Bangladesh Zone / Upazila *
                  </label>
                  <select
                    value={area}
                    onChange={e => setArea(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                  >
                    <DistrictOptions />
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Street Address / House / Flat *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="House, road, area"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Pin your delivery location on the map *
                </label>
                <AddressPinPicker district={area} value={pin} onChange={setPin} />
                {outsideLaunchCity && (
                  <p className="mt-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Foodio does not deliver to this area yet. We are live in Narsingdi, Chattogram, Cox's Bazar and Sylhet.
                  </p>
                )}
                {!!pausedCity && (
                  <p className="mt-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Foodio ordering is paused in {pausedCity} right now. Please try again a little later.
                  </p>
                )}
                {!outsideLaunchCity && !pausedCity && range.status === 'need_pin' && (
                  <p className="mt-2 text-xs font-semibold text-neutral-600">
                    Please drop a pin so we can check that this restaurant delivers to you.
                  </p>
                )}
                {!outsideLaunchCity && !pausedCity && range.status === 'too_far' && (
                  <p className="mt-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {currentRestaurantName || 'This restaurant'} delivers within {range.radiusKm} km, but your pin is {range.distanceKm} km away. Move the pin or choose a closer restaurant.
                  </p>
                )}
                {!outsideLaunchCity && !pausedCity && range.status === 'ok' && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    Great, {range.distanceKm} km from the restaurant. We deliver to you.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Call when outside, leave at reception..."
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                />
              </div>
            </div>

            {/* Payment Method Card */}
            <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
                <CreditCard className="w-5 h-5 text-[#FF3B14]" />
                <h3 className="font-bold text-base text-neutral-900">
                  2. Payment Method
                </h3>
              </div>

              <div className={`grid grid-cols-1 gap-3 ${ONLINE_PAYMENT_ENABLED ? 'sm:grid-cols-2' : ''}`}>
                {/* Cash on Delivery */}
                <label
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'cod'
                      ? 'border-[#FF3B14] bg-orange-50/50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF3B14] flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Cash on Delivery</div>
                      <div className="text-[11px] text-neutral-500">Pay when food arrives</div>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="w-4 h-4 accent-[#FF3B14]"
                  />
                </label>

                {/* Online Payment (hidden until a payment gateway is connected) */}
                {ONLINE_PAYMENT_ENABLED && (
                <label
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'online'
                      ? 'border-[#FF3B14] bg-orange-50/50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Online Payment</div>
                      <div className="text-[11px] text-neutral-500">bKash / Nagad / Cards</div>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'online'}
                    onChange={() => setPaymentMethod('online')}
                    className="w-4 h-4 accent-[#FF3B14]"
                  />
                </label>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Place Order (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs space-y-5 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <h3 className="font-bold text-base text-neutral-900">Order Summary</h3>
                <span className="text-xs text-neutral-500">{cartItems.length} items</span>
              </div>

              {/* Items List */}
              <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
                {cartItems.map(ci => (
                  <div key={ci.item.id} className="flex items-center justify-between text-xs gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-[#FF3B14]">{ci.quantity}x</span>
                      <div className="min-w-0">
                        <span className="text-neutral-800 font-medium truncate block">{ci.item.name}</span>
                        {ci.note && (
  <div className="text-[11px] text-amber-700 break-words">Note: {ci.note}</div>
)}
                      </div>
                    </div>
                    <span className="font-bold text-neutral-900 shrink-0">
                      ৳{ci.item.price * ci.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {/* Promo Code Input */}
              <div className="pt-2 border-t border-neutral-100">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter coupon code"
                    value={promoCode}
                    onChange={e => {
                      setPromoCode(e.target.value);
                      if (promoApplied) resetPromo();
                      setPromoMsg('');
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-neutral-300 rounded-xl uppercase font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    disabled={promoBusy}
                    className="px-3 py-1.5 bg-neutral-900 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoMsg && <p className="text-[11px] text-red-600 font-semibold mt-1.5">{promoMsg}</p>}
                {promoApplied && (
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Coupon applied: ৳{discount} discount
                  </p>
                )}
              </div>

              {/* Cost Breakdown */}
              <div className="space-y-2 pt-2 border-t border-neutral-100 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-neutral-900">৳{subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-neutral-900">
                    {deliveryFee === 0 ? <span className="text-emerald-600">FREE</span> : `৳${deliveryFee}`}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount</span>
                    <span>-৳{discount}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-neutral-200 flex justify-between text-base font-extrabold text-neutral-900">
                  <span>Total Payable</span>
                  <span className="text-[#FF3B14] text-lg">৳{finalTotal}</span>
                </div>
              </div>

              {cartNotice && (
                <div role="status" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                  {cartNotice}
                </div>
              )}

              {placeError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {placeError}
                </div>
              )}

              {/* Place Order CTA (website only - the app has its own fixed bar below) */}
              {!IS_APP && (
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  disabled={orderBlocked}
                  icon={<ArrowRight className="w-4 h-4" />}
                  iconPosition="right"
                >
                  Place Order — ৳{finalTotal}
                </Button>
              )}

              <div className="text-[11px] text-center text-neutral-400">
                By placing order you agree to Foodio's Bangladesh customer delivery policy.
              </div>
            </div>
          </div>
          {/* App: always-visible Place Order bar (bottom nav is hidden on checkout, so it sits at the very bottom) */}
          {IS_APP && (
            <div
              className="fixed left-0 right-0 bottom-0 z-40 px-4 pt-3 bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-[0_-8px_24px_rgba(0,0,0,.06)] lg:hidden"
              style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
            >
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                disabled={orderBlocked}
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
              >
                Place Order — ৳{finalTotal}
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
