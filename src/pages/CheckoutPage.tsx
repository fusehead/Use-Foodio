import { getPlatformPublic } from '../services/platformStore';
import { PhoneVerifyModal } from '../components/auth/PhoneVerifyModal';
import { OrderSuccess } from '../components/order/OrderSuccess';
import React, { useState, useEffect, useRef } from 'react';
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
import { AddressPinPicker, PinAddressInfo } from '../components/maps/AddressPinPicker';
import { useLiveOffers } from '../services/liveOffers';
import { UpsellCarousel } from '../components/cart/UpsellCarousel';
import { checkDeliveryRange } from '../services/delivery';
import { useCityStates, isCityOpen } from '../services/serviceAreas';
import { isLaunchDistrict, LAUNCH_CITIES, districtOf } from '../data/bangladeshLocations';
import { isOnlinePaymentAvailable, startOnlinePayment } from '../services/onlinePay';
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
  Pencil,
  Ticket,
  X,
  Home,
  Briefcase,
} from 'lucide-react';

// Online payment (EPS: bKash / Nagad / Cards) shows only on the website and only when the payment server says it is switched on
// (push-worker/pay-api.js, PAY_ENABLED=1). Otherwise checkout is Cash on Delivery only.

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
  const { user, addresses, addOrder, addAddress } = useAuth();
  const { offers } = useLiveOffers();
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
  const [apartment, setApartment] = useState('');
  const [editPersonal, setEditPersonal] = useState(false);
  const [saveAddr, setSaveAddr] = useState(false);
  const [saveLabel, setSaveLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const autoAddress = useRef(false); // true while the street address was filled by the map (so a new pin may replace it)
  const [paymentMethodRaw, setPaymentMethod] = useState<'cod' | 'online'>('cod');
  const [onlineAvailable, setOnlineAvailable] = useState(false);
  useEffect(() => {
    let alive = true;
    isOnlinePaymentAvailable().then(ok => { if (alive) setOnlineAvailable(ok); });
    return () => { alive = false; };
  }, []);
  const paymentMethod: 'cod' | 'online' = onlineAvailable ? paymentMethodRaw : 'cod';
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
    autoAddress.current = false;
    setApartment('');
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

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    void applyCode(promoCode);
  };

  const applyCode = async (rawInput: string) => {
    setPromoMsg('');
    const raw = rawInput.trim();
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
  // The drop-down only offers the cities we serve. A value outside them ("All Bangladesh", an old "Dhaka")
  // made it SHOW the first city while keeping the hidden value, so the order could not be placed.
  useEffect(() => {
    const known = [area, cartRestaurant?.area, cartRestaurant?.location]
      .map(v => districtOf(v || ''))
      .find(d => LAUNCH_CITIES.some(c => c.district === d));
    const next = known || LAUNCH_CITIES[0]?.district || '';
    if (next && next !== area) setArea(next);
  }, [area, cartRestaurant]);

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
  // Why the Place Order button is off (shown next to it, so the customer is never left guessing)
  const blockReason = restaurantClosed
    ? `${currentRestaurantName || 'This restaurant'} is closed right now`
    : outsideLaunchCity
    ? 'We do not deliver to this area yet'
    : pausedCity
    ? `Ordering is paused in ${pausedCity} right now`
    : range.status === 'need_pin'
    ? 'Set your delivery location on the map to continue'
    : range.status === 'too_far'
    ? `Your location is ${range.distanceKm} km away (this restaurant delivers within ${range.radiusKm} km)`
    : '';

  const handlePinAddress = (info: PinAddressInfo) => {
    if (!address.trim() || autoAddress.current) {
      setAddress(info.address);
      autoAddress.current = true;
    }
  };

  const saveAddressIfWanted = (fullAddress: string) => {
    if (!saveAddr || !user) return;
    if (addresses.some(a => a.address === fullAddress && a.area === area)) return;
    addAddress({
      label: saveLabel,
      name: customerName,
      phone,
      area,
      address: fullAddress,
      instructions,
      isDefault: addresses.length === 0,
      ...(pin ? { lat: pin.lat, lng: pin.lng } : {}),
    });
  };

  // A mobile number proved by SMS code is needed before the first order (one number = one account).
  const [verifyOpen, setVerifyOpen] = useState(false);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderBlocked) return;
    if (cartItems.length === 0) return;
    if (!customerName.trim() || !phone.trim()) {
      setEditPersonal(true);
      setPlaceError('Please add your name and phone number.');
      return;
    }
    if (!address.trim()) {
      setPlaceError('Please add your street address (house, road, area).');
      return;
    }
    const fullAddress = apartment.trim() ? `${address.trim()} (Apt/Floor: ${apartment.trim()})` : address.trim();
    if (user && !user.phoneVerified) {
      setVerifyOpen(true);
      return;
    }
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
    let redirecting = false;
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
        address: fullAddress,
        area,
        instructions,
      };

      // Online payment: the order is NOT created here. The server keeps the order, sends the customer to the EPS payment page
      // and creates the order only after EPS confirms the money (see PaymentResultPage).
      if (paymentMethod === 'online') {
        const started = await startOnlinePayment({
          orderId: demoId,
          restaurantId: orderRestaurantId,
          restaurantName: currentRestaurantName || 'Restaurant',
          restaurantImage: cartItems[0]?.item.image || '',
          customerName,
          phone,
          address: fullAddress,
          area,
          instructions,
          cityId: districtOf(area),
          ...(pin ? { customerLat: pin.lat, customerLng: pin.lng } : {}),
          items: cartItems,
          subtotal,
          deliveryFee,
          discount,
          promoCode: promoApplied ? appliedCode : '',
          total: finalTotal,
        });
        if (!started.ok) {
          if (claimedCode) await releasePromo(user?.id || '', claimedCode);
          setPlaceError(started.message);
          return;
        }
        saveAddressIfWanted(fullAddress);
        redirecting = true;
        // In the Android app an outside address opens in the phone's browser; the app itself waits on the
        // result screen, which asks the server until the payment is confirmed.
        window.location.href = started.redirectUrl;
        if (IS_APP) navigate(`/payment/result?txn=${encodeURIComponent(started.txn)}`);
        return;
      }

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
        address: fullAddress,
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
            address: fullAddress,
            area,
            instructions,
          },
          createdAt: 'Just now',
          estimatedDeliveryTime: '25-35 min',
        };
        addOrder(newOrder);
        saveAddressIfWanted(fullAddress);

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
      if (!redirecting) setLoading(false);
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

  // 16px on phones: iPhone Safari zooms the whole page when an input smaller than 16px gets focus
  const INPUT =
    'w-full px-3 py-2.5 text-base sm:text-sm border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B14]';

  // Coupons that fit THIS restaurant (the same list the Offers screen shows)
  const cartRid = cartItems[0]?.restaurantId;
  const voucherList = offers.filter(o => {
    if (o.restaurantIds && o.restaurantIds.length) return !!cartRid && o.restaurantIds.includes(cartRid);
    return o.applicableTo === 'All restaurants' || o.applicableTo.toLowerCase() === (currentRestaurantName || '').toLowerCase();
  });

  const costBreakdown = (
    <div className="space-y-2 text-xs text-neutral-600">
      <div className="flex justify-between">
        <span>Subtotal</span>
        <span className="font-semibold text-neutral-900">৳{subtotal}</span>
      </div>
      <div className="flex justify-between">
        <span>Delivery fee</span>
        <span className="font-semibold text-neutral-900">
          {deliveryFee === 0 ? <span className="text-emerald-600">FREE</span> : `৳${deliveryFee}`}
        </span>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-emerald-600 font-medium">
          <span>Discount{appliedCode ? ` (${appliedCode})` : ''}</span>
          <span>-৳{discount}</span>
        </div>
      )}
      <div className="pt-3 border-t border-neutral-200 flex justify-between items-baseline text-base font-extrabold text-neutral-900">
        <span>Total payable</span>
        <span className="text-[#FF3B14] text-lg">৳{finalTotal}</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-50/50 pt-20 pb-56 lg:pb-24">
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 sm:mt-6">
        <div className="py-2 sm:py-4">
          <h1 className={`text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight ${IS_APP ? 'hidden' : ''}`}>
            Review and place your order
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

        <form id="checkout-form" onSubmit={handlePlaceOrder} className="mt-4 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left column: address, personal details, payment */}
          <div className="lg:col-span-7 space-y-5">
            {/* Delivery address */}
            <div className="bg-white rounded-3xl border border-neutral-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#FF3B14]" />
                <h3 className="font-extrabold text-base text-neutral-900">Delivery address</h3>
              </div>

              {addresses.length > 0 && (
                <div className="-mx-1 px-1 flex gap-2 overflow-x-auto pb-1">
                  {addresses.map(addr => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={`shrink-0 px-3 py-1.5 rounded-full border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        address === addr.address
                          ? 'bg-orange-50 border-[#FF3B14] text-[#FF3B14]'
                          : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{addr.label}: {addr.area}</span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <AddressPinPicker district={area} value={pin} onChange={setPin} onAddress={handlePinAddress} />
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
                    Please set your delivery location so we can check that this restaurant delivers to you.
                  </p>
                )}
                {!outsideLaunchCity && !pausedCity && range.status === 'too_far' && (
                  <p className="mt-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {currentRestaurantName || 'This restaurant'} delivers within {range.radiusKm} km, but your location is {range.distanceKm} km away. Move the pin or choose a closer restaurant.
                  </p>
                )}
                {!outsideLaunchCity && !pausedCity && range.status === 'ok' && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    Great, {range.distanceKm} km from the restaurant. We deliver to you.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Zone / Upazila *</label>
                  <select value={area} onChange={e => setArea(e.target.value)} className={INPUT}>
                    <DistrictOptions />
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Street address / house *</label>
                  <input
                    type="text"
                    required
                    placeholder="House, road, area"
                    value={address}
                    onChange={e => {
                      autoAddress.current = false;
                      setAddress(e.target.value);
                    }}
                    className={INPUT}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Apartment / floor (optional)</label>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="e.g. Flat 4B, 3rd floor"
                  value={apartment}
                  onChange={e => setApartment(e.target.value)}
                  className={INPUT}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Note to rider (optional)</label>
                <textarea
                  rows={2}
                  maxLength={200}
                  placeholder="e.g. building name, landmark, call at the gate"
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  className={`${INPUT} resize-none`}
                />
              </div>

              {user && (
                <div className="pt-1">
                  <label className="flex items-center gap-2 text-sm font-semibold text-neutral-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddr}
                      onChange={e => setSaveAddr(e.target.checked)}
                      className="w-4 h-4 accent-[#FF3B14]"
                    />
                    Save this address for the next order
                  </label>
                  {saveAddr && (
                    <div className="mt-2 flex gap-2">
                      {(['Home', 'Work', 'Other'] as const).map(l => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setSaveLabel(l)}
                          className={`px-3.5 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
                            saveLabel === l ? 'bg-orange-50 border-[#FF3B14] text-[#FF3B14]' : 'bg-white border-neutral-200 text-neutral-700'
                          }`}
                        >
                          {l === 'Home' ? <Home className="w-3.5 h-3.5" /> : l === 'Work' ? <Briefcase className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                          {l}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Personal details */}
            <div className="bg-white rounded-3xl border border-neutral-200 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-[#FF3B14]" />
                  <h3 className="font-extrabold text-base text-neutral-900">Personal details</h3>
                </div>
                {customerName && phone && (
                  <button
                    type="button"
                    onClick={() => setEditPersonal(v => !v)}
                    className="flex items-center gap-1 text-xs font-extrabold text-neutral-900"
                  >
                    <Pencil className="w-3.5 h-3.5" /> {editPersonal ? 'Done' : 'Edit'}
                  </button>
                )}
              </div>
              {!editPersonal && customerName && phone ? (
                <div className="mt-3 text-sm">
                  <div className="font-bold text-neutral-900">{customerName}</div>
                  <div className="text-neutral-600">{phone}</div>
                  <p className="mt-1 text-[11px] text-neutral-500">The rider may call or text this number about your delivery.</p>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Your name *</label>
                    <input type="text" required value={customerName} onChange={e => setCustomerName(e.target.value)} className={INPUT} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Phone number (rider may call) *</label>
                    <input type="tel" inputMode="tel" required value={phone} onChange={e => setPhone(e.target.value)} className={INPUT} />
                  </div>
                </div>
              )}
            </div>

            {/* Payment method */}
            <div className="bg-white rounded-3xl border border-neutral-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FF3B14]" />
                <h3 className="font-extrabold text-base text-neutral-900">Payment method</h3>
              </div>

              <div className={`grid grid-cols-1 gap-3 ${onlineAvailable ? 'sm:grid-cols-2' : ''}`}>
                <label
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'cod' ? 'border-[#FF3B14] bg-orange-50/50' : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF3B14] flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-neutral-900">Cash on delivery</div>
                      <div className="text-[11px] text-neutral-500">Pay when the food arrives</div>
                    </div>
                  </div>
                  <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="w-4 h-4 accent-[#FF3B14]" />
                </label>

                {onlineAvailable && (
                  <label
                    className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                      paymentMethod === 'online' ? 'border-[#FF3B14] bg-orange-50/50' : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-neutral-900">Online payment</div>
                        <div className="text-[11px] text-neutral-500">bKash / Nagad / Cards</div>
                      </div>
                    </div>
                    <input type="radio" name="payment" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} className="w-4 h-4 accent-[#FF3B14]" />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Right column: your order, vouchers, total */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl border border-neutral-200 p-5 sm:p-6 shadow-xs space-y-5 lg:sticky lg:top-24">
              <div>
                <h3 className="font-extrabold text-base text-neutral-900">Your order from</h3>
                <p className="text-sm text-neutral-500 font-semibold">{currentRestaurantName}</p>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                {cartItems.map(ci => (
                  <div key={ci.item.id} className="flex items-center justify-between text-sm gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {ci.item.image ? (
                        <img
                          src={ci.item.image}
                          alt=""
                          loading="lazy"
                          className="w-11 h-11 rounded-xl object-cover bg-neutral-100 shrink-0"
                          onError={e => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                        />
                      ) : null}
                      <div className="min-w-0">
                        <span className="text-neutral-900 font-semibold truncate block">{ci.item.name}</span>
                        <span className="text-[11px] font-bold text-[#FF3B14]">{ci.quantity} x ৳{ci.item.price}</span>
                      </div>
                    </div>
                    <span className="font-bold text-neutral-900 shrink-0">৳{ci.item.price * ci.quantity}</span>
                  </div>
                ))}
              </div>

              <UpsellCarousel />

              {/* Vouchers */}
              {voucherList.length > 0 && (
                <div className="pt-4 border-t border-neutral-100">
                  <h4 className="font-extrabold text-sm text-neutral-900">Vouchers for your order</h4>
                  <div className="mt-2 -mx-1 px-1 flex gap-3 overflow-x-auto snap-x pb-1">
                    {voucherList.map(o => {
                      const applied = promoApplied && appliedCode === o.code;
                      const short = Math.max(0, Math.ceil(o.minOrder - subtotal));
                      const locked = short > 0;
                      return (
                        <div
                          key={o.id}
                          className={`snap-start shrink-0 w-[250px] rounded-2xl border p-3 ${
                            applied ? 'border-emerald-300 bg-emerald-50/60' : 'border-neutral-200 bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF3B14] flex items-center justify-center shrink-0">
                              <Ticket className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-neutral-900 truncate">{o.title}</div>
                              <div className="text-[11px] font-bold text-[#FF3B14]">{o.badge}</div>
                            </div>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold text-neutral-500 bg-neutral-100 rounded-full px-2 py-1 truncate">
                              {o.minOrder > 0 ? `Min. order ৳${o.minOrder}` : 'No minimum'} • {o.validUntil}
                            </span>
                            {applied ? (
                              <button
                                type="button"
                                onClick={() => {
                                  resetPromo();
                                  setPromoCode('');
                                }}
                                className="text-xs font-extrabold text-emerald-700 shrink-0"
                              >
                                Applied ✓
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={promoBusy || locked}
                                onClick={() => {
                                  setPromoCode(o.code);
                                  void applyCode(o.code);
                                }}
                                className="text-xs font-extrabold text-[#FF3B14] disabled:text-neutral-400 shrink-0"
                              >
                                {locked ? `Add ৳${short}` : 'Apply'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Coupon code typed by hand */}
              <div className={voucherList.length > 0 ? '' : 'pt-4 border-t border-neutral-100'}>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Have a coupon code?"
                    value={promoCode}
                    onChange={e => {
                      setPromoCode(e.target.value);
                      if (promoApplied) resetPromo();
                      setPromoMsg('');
                    }}
                    className="flex-1 px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl uppercase font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    disabled={promoBusy}
                    className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 cursor-pointer disabled:opacity-60"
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

              <div className="pt-4 border-t border-neutral-100">{costBreakdown}</div>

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

              {/* Place Order (desktop: here. Phones: the fixed bar at the bottom of the screen) */}
              <div className="hidden lg:block space-y-2">
                {blockReason && <p className="text-xs font-semibold text-amber-700 text-center">{blockReason}</p>}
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
                  Place order — ৳{finalTotal}
                </Button>
              </div>

              <div className="text-[11px] text-center text-neutral-400">
                By placing order you agree to Foodio's Bangladesh customer delivery policy.
              </div>
            </div>
          </div>

          {user && !user.phoneVerified && (
            <div className="lg:col-span-12 order-last p-3.5 bg-orange-50 border border-orange-200 rounded-2xl text-xs text-orange-800 font-semibold">
              To place your order we need to verify your mobile number with an SMS code. You will be asked when you press Place Order.
            </div>
          )}

          {/* Phones: total + Place Order always visible at the bottom */}
          <div
            className="fixed left-0 right-0 bottom-0 z-40 px-4 pt-3 bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-[0_-8px_24px_rgba(0,0,0,.06)] lg:hidden"
            style={{ paddingBottom: 'calc(var(--sab, env(safe-area-inset-bottom, 0px)) + 12px)' }}
          >
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold text-neutral-900">
                  Total <span className="text-[11px] font-medium text-neutral-500">(incl. delivery)</span>
                </div>
                <button type="button" onClick={() => setSummaryOpen(true)} className="text-xs font-bold text-neutral-900 underline">
                  See summary
                </button>
              </div>
              <div className="text-right leading-tight">
                <div className="text-lg font-extrabold text-[#FF3B14]">৳{finalTotal}</div>
                {discount > 0 && <div className="text-[11px] font-semibold text-neutral-400 line-through">৳{total}</div>}
              </div>
            </div>
            {blockReason && <p className="mt-2 text-[11px] font-semibold text-amber-700">{blockReason}</p>}
            <div className="mt-2.5">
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
                Place order
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* "See summary" sheet (phones) */}
      {summaryOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Order summary">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setSummaryOpen(false)} />
          <div
            className="absolute left-0 right-0 bottom-0 bg-white rounded-t-3xl p-5 shadow-2xl"
            style={{ paddingBottom: 'calc(var(--sab, env(safe-area-inset-bottom, 0px)) + 20px)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-neutral-900">Order summary</h3>
              <button type="button" onClick={() => setSummaryOpen(false)} aria-label="Close" className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            {costBreakdown}
          </div>
        </div>
      )}

      <PhoneVerifyModal
        open={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        initialPhone={phone}
        onVerified={() => {
          setVerifyOpen(false);
          // the number is verified: place the order now, the customer does not press the button again
          setTimeout(() => (document.getElementById('checkout-form') as HTMLFormElement | null)?.requestSubmit(), 150);
        }}
      />
    </div>
  );
};
