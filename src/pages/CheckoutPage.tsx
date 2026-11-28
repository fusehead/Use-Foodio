import React, { useState, useEffect } from 'react';
import { IS_APP } from '../appMode';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { FoodioAPI } from '../services/api';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { findPromo, hasUsedPromo, claimPromo, validatePromo, promoDiscount } from '../services/promos';
import { OrderDetails, Order } from '../types';
import { DistrictOptions } from '../components/common/DistrictOptions';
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

export const CheckoutPage: React.FC = () => {
  const {
    cartItems,
    currentRestaurantName,
    subtotal,
    deliveryFee,
    total,
    clearCart,
  } = useCart();
  const { selectedLocation, availableLocations } = useLocation();
  const { user, addresses, addOrder } = useAuth();
  const navigate = useNavigate();

  // Find default address if available
  const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];

  // Form State
  const [customerName, setCustomerName] = useState(user?.name || 'Ahnaf Mahir');
  const [phone, setPhone] = useState(user?.phone || '01712345678');
  const [address, setAddress] = useState(defaultAddr?.address || '');
  const [area, setArea] = useState(defaultAddr?.area || (selectedLocation || 'Dhaka'));
  const [instructions, setInstructions] = useState(defaultAddr?.instructions || 'Please call upon arrival at the gate.');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');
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

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (restaurantClosed) return;
    if (!customerName || !phone || !address || cartItems.length === 0) return;

    setLoading(true);
    setPlaceError(null);
    try {
      const demoId = `FD-${Math.floor(1000 + Math.random() * 9000)}`;

      // One use per customer: reserve the coupon first (the database refuses a second use).
      if (promoApplied && appliedCode) {
        try {
          await claimPromo(user?.id || '', appliedCode, demoId);
        } catch (err: any) {
          resetPromo();
          setPromoMsg(
            err?.message === 'PROMO_ALREADY_USED'
              ? 'You have already used this coupon, so it was removed. Your order was NOT placed - please check the total and place it again.'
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
        restaurantId: cartItems[0]?.restaurantId || 'narsingdi-burger-house',
        restaurantName: currentRestaurantName || 'Restaurant',
        restaurantImage: cartItems[0]?.item.image || 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80',
        deliveryAddress: deliveryInfo,
        customerName,
        customerId: user?.id || '',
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
          restaurantId: cartItems[0]?.restaurantId || 'narsingdi-burger-house',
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
        setPlaceError(res.message || 'Could not place the order. Please try again.');
      }
    } catch (err) {
      console.error('Place order failed:', err);
      setPlaceError('Could not place the order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // If order is confirmed, display the Order Confirmation timeline
  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-neutral-50/50 pt-24 pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-xl space-y-6 text-center">
            {/* Success icon & Celebration */}
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Order Received!</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight">
                Order #{confirmedOrder.orderId}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                Thank you, {confirmedOrder.customerName}. Your meal from{' '}
                <strong>{confirmedOrder.restaurantName || currentRestaurantName || 'Restaurant'}</strong> is being prepared.
              </p>
            </div>

            {/* Live Timeline Component */}
            <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200/80 text-left space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-200 text-xs font-bold text-neutral-700">
                <span>Order Status Timeline</span>
                <span className="text-[#FF3B14] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Est. 25-35 min
                </span>
              </div>

              {/* Steps */}
              <div className="space-y-4 text-xs">
                {/* Step 1: Received */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-bold text-neutral-900">Order Received</div>
                    <div className="text-[11px] text-neutral-400">
                      Dispatched to kitchen at {confirmedOrder.createdAt}
                    </div>
                  </div>
                </div>

                {/* Step 2: Preparing (Active) */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#FF3B14] text-white flex items-center justify-center shrink-0 mt-0.5 animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                  <div>
                    <div className="font-bold text-[#FF3B14]">Restaurant Preparing</div>
                    <div className="text-[11px] text-neutral-500">
                      Master chef is packaging your hot meal
                    </div>
                  </div>
                </div>

                {/* Step 3: Picked Up */}
                <div className="flex items-start gap-3 opacity-60">
                  <div className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-500 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-neutral-400" />
                  </div>
                  <div>
                    <div className="font-semibold text-neutral-700">Rider Picked Up</div>
                    <div className="text-[11px] text-neutral-400">Foodio dispatch in transit</div>
                  </div>
                </div>

                {/* Step 4: On the way */}
                <div className="flex items-start gap-3 opacity-60">
                  <div className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-500 flex items-center justify-center shrink-0 mt-0.5">
                    <Bike className="w-3 h-3 text-neutral-500" />
                  </div>
                  <div>
                    <div className="font-semibold text-neutral-700">On The Way</div>
                    <div className="text-[11px] text-neutral-400">Heading towards {confirmedOrder.address}, {confirmedOrder.area}</div>
                  </div>
                </div>

                {/* Step 5: Delivered */}
                <div className="flex items-start gap-3 opacity-60">
                  <div className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-500 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400" />
                  </div>
                  <div>
                    <div className="font-semibold text-neutral-700">Delivered</div>
                    <div className="text-[11px] text-neutral-400">Enjoy your Foodio meal!</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Items Review */}
            <div className="p-4 bg-white rounded-2xl border border-neutral-100 text-left text-xs space-y-2">
              <div className="font-bold text-neutral-900 text-sm mb-1">
                Order Summary ({confirmedOrder.items.length} dishes)
              </div>
              {confirmedOrder.items.map(ci => (
                <div key={ci.item.id} className="flex justify-between text-neutral-600">
                  <span>{ci.quantity}x {ci.item.name}</span>
                  <span className="font-semibold text-neutral-900">৳{ci.item.price * ci.quantity}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-neutral-100 flex justify-between font-bold text-neutral-900">
                <span>{confirmedOrder.paymentMethod === 'cod' ? 'Total to pay (Cash on Delivery)' : 'Total paid (Online)'}</span>
                <span className="text-[#FF3B14] font-extrabold text-sm">৳{confirmedOrder.total}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                variant="primary"
                size="md"
                icon={<Bike className="w-4 h-4" />}
                onClick={() => navigate(`/account/orders/${confirmedOrder.orderId}/track`)}
              >
                Track Live Delivery
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => navigate(`/account/orders/${confirmedOrder.orderId}`)}
              >
                View Receipt
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => navigate('/restaurants')}
              >
                Back to Restaurants
              </Button>
            </div>
          </div>
        </div>
      </div>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                {/* Online Payment */}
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
                      <span className="text-neutral-800 font-medium truncate">{ci.item.name}</span>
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

              {placeError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {placeError}
                </div>
              )}

              {/* Place Order CTA */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                disabled={restaurantClosed}
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
              >
                Place Order — ৳{finalTotal}
              </Button>

              <div className="text-[11px] text-center text-neutral-400">
                By placing order you agree to Foodio's Bangladesh customer delivery policy.
              </div>
            </div>
          </div>
          {/* App: always-visible Place Order bar above the bottom navigation */}
          {IS_APP && (
            <div
              className="fixed left-0 right-0 z-40 px-4 pt-2 pb-2 bg-white/95 backdrop-blur-md border-t border-neutral-200 lg:hidden"
              style={{ bottom: 'calc(4.5rem + var(--sab))' }}
            >
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                disabled={restaurantClosed}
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
