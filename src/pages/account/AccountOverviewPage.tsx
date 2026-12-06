import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useCart } from '../../context/CartContext';
import { getStoredRestaurants } from '../../services/restaurantStorage';
import { Button } from '../../components/common/Button';
import { IS_APP } from '../../appMode';
import {
  ShoppingBag,
  Clock,
  Heart,
  MapPin,
  ArrowRight,
  Bike,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

export const AccountOverviewPage: React.FC = () => {
  const { user, orders, activeOrder, addresses } = useAuth();
  const { favorites } = useFavorites();
  // count only restaurants that still exist
  const favoriteCount = favorites.filter(id => getStoredRestaurants().some(r => r.id === id)).length;
  const { addToCart, setIsCartOpen } = useCart();
  const navigate = useNavigate();

  const handleReorder = (order: typeof orders[0]) => {
    order.items.forEach(ci => {
      addToCart(ci.item, { id: order.restaurantId, name: order.restaurantName, deliveryFee: order.deliveryFee }, ci.quantity);
    });
    setIsCartOpen(true);
  };

  return (
    <AccountLayout>
      <div className="space-y-6">
        {/* Welcome Greeting */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs">
          {!IS_APP && (
            <>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
            Hello, {user?.name.split(' ')[0]} 👋
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-neutral-500">
            Welcome to your Foodio account. Track deliveries, inspect past receipts, or reorder your favorite meals across Bangladesh.
          </p>

            </>
          )}

          {/* 4 Summary Cards */}
          <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 ${IS_APP ? '' : 'mt-6'}`}>
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#FF3B14] flex items-center justify-center mb-2">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">
                {orders.length}
              </div>
              <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide">
                Total Orders
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">
                {activeOrder ? '1' : '0'}
              </div>
              <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide">
                Active Order
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100">
              <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-500 flex items-center justify-center mb-2">
                <Heart className="w-4 h-4" />
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">
                {favoriteCount}
              </div>
              <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide">
                Favorites
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-2">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-neutral-900">
                {addresses.length}
              </div>
              <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wide">
                Saved Addresses
              </div>
            </div>
          </div>
        </div>

        {/* Active Order Highlight Card */}
        {activeOrder ? (
          <div className="bg-gradient-to-r from-orange-500 via-[#FF3B14] to-[#E02600] rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-xs font-bold mb-2">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>Order in Progress · #{activeOrder.id}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                  {activeOrder.restaurantName}
                </h3>
                <div className="flex items-center gap-3 text-xs text-orange-100 mt-1">
                  <span>Status: <strong>Preparing Your Order</strong></span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Est. {activeOrder.estimatedDeliveryTime || '25-35 min'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  variant="dark"
                  size="md"
                  onClick={() => navigate(`/account/orders/${activeOrder.id}/track`)}
                  icon={<Bike className="w-4 h-4 text-orange-400" />}
                >
                  Track Order
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => navigate(`/account/orders/${activeOrder.id}`)}
                  className="bg-white/10 text-white border-white/30 hover:bg-white/20"
                >
                  View Details
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 border border-neutral-200/90 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-neutral-900">No active orders</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Hungry? Check what's cooking right now in Bangladesh.</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => navigate('/restaurants')}>
              Explore Restaurants
            </Button>
          </div>
        )}

        {/* Recent Orders List */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <h3 className="font-bold text-base sm:text-lg text-neutral-900">Recent Orders</h3>
            <Link to="/account/orders" className="text-xs font-bold text-[#FF3B14] hover:underline flex items-center gap-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3.5">
            {orders.slice(0, 3).map(order => (
              <div
                key={order.id}
                className="p-4 rounded-2xl border border-neutral-100 hover:border-neutral-200 transition-all bg-white hover:bg-neutral-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <img loading="lazy" decoding="async"
                    src={order.restaurantImage || 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=100&q=80'}
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover border border-neutral-100 shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-neutral-900">{order.restaurantName}</h4>
                      <span className="text-[10px] font-mono text-neutral-400">#{order.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          order.status === 'delivered'
                            ? 'bg-emerald-50 text-emerald-600'
                            : order.status === 'preparing'
                            ? 'bg-orange-50 text-[#FF3B14]'
                            : 'bg-neutral-100 text-neutral-500'
                        }`}
                      >
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-500 mt-1">
                      {order.items.map(i => `${i.quantity}x ${i.item.name}`).join(', ')}
                    </p>

                    <div className="text-xs font-semibold text-neutral-900 mt-1">
                      ৳{order.total} · <span className="text-neutral-400 font-normal">{order.createdAt}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                  <Link
                    to={`/account/orders/${order.id}`}
                    className="px-3 py-1.5 rounded-xl border border-neutral-200 hover:bg-neutral-100 text-xs font-bold text-neutral-700 transition-colors"
                  >
                    View Details
                  </Link>

                  {order.status === 'delivered' && (
                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF3B14] text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reorder</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AccountLayout>
  );
};
