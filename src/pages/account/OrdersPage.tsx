import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { EmptyState } from '../../components/common/EmptyState';
import { RotateCcw, ArrowRight, Clock, Bike, CheckCircle2 } from 'lucide-react';
import { Order } from '../../types';

export const OrdersPage: React.FC = () => {
  const { orders } = useAuth();
  const { addToCart, setIsCartOpen } = useCart();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');

  const filteredOrders = orders.filter(order => {
    if (activeTab === 'all') return true;
    if (activeTab === 'active') {
      return (
        order.status === 'received' ||
        order.status === 'preparing' ||
        order.status === 'picked_up' ||
        order.status === 'on_the_way'
      );
    }
    return order.status === activeTab;
  });

  const handleReorder = (order: Order) => {
    order.items.forEach(ci => {
      addToCart(
        ci.item,
        {
          id: order.restaurantId,
          name: order.restaurantName,
          deliveryFee: order.deliveryFee,
        },
        ci.quantity
      );
    });
    setIsCartOpen(true);
  };

  return (
    <AccountLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111418] tracking-tight">
              My Orders
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-neutral-500">
              Inspect your past and active food deliveries across Bangladesh.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-xl shadow-xs shrink-0">
            {(['all', 'active', 'delivered', 'cancelled'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg capitalize transition-colors cursor-pointer ${
                  activeTab === tab
                    ? 'bg-[#111418] text-white shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map(order => {
              const isActive =
                order.status === 'received' ||
                order.status === 'preparing' ||
                order.status === 'picked_up' ||
                order.status === 'on_the_way';

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-200/90 shadow-xs hover:shadow-md transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-100 gap-2">
                    <div className="flex items-center gap-3">
                      <img loading="lazy" decoding="async"
                        src={order.restaurantImage || 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=100&q=80'}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover border border-neutral-100 shrink-0"
                      />
                      <div>
                        <h3 className="font-bold text-base text-neutral-900 leading-snug">
                          {order.restaurantName}
                        </h3>
                        <div className="text-xs text-neutral-400">
                          Order <span className="font-mono font-semibold text-neutral-700">#{order.id}</span> · {order.createdAt}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          order.status === 'delivered'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/60'
                            : isActive
                            ? 'bg-orange-50 text-[#FF3B14] border border-orange-200/60'
                            : 'bg-neutral-100 text-neutral-500'
                        }`}
                      >
                        {order.status === 'preparing'
                          ? 'Preparing Food'
                          : order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  {/* Items summary */}
                  <div className="space-y-1.5 text-xs text-neutral-600">
                    {order.items.map(ci => (
                      <div key={ci.item.id} className="flex justify-between">
                        <span>
                          <strong className="text-neutral-900">{ci.quantity}x</strong> {ci.item.name}
                        </span>
                        <span className="font-medium text-neutral-900">
                          ৳{ci.item.price * ci.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Total & Action Bar */}
                  <div className="pt-3 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-neutral-400">Total Paid ({order.paymentMethod === 'cod' ? 'COD' : 'Online'}):</span>{' '}
                      <strong className="text-sm font-extrabold text-neutral-900">৳{order.total}</strong>
                    </div>

                    <div className="flex items-center gap-2">
                      {isActive && (
                        <Link
                          to={`/account/orders/${order.id}/track`}
                          className="px-3.5 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e02600] text-white font-bold transition-colors flex items-center gap-1 shadow-sm"
                        >
                          <Bike className="w-3.5 h-3.5" />
                          <span>Track Live</span>
                        </Link>
                      )}

                      <Link
                        to={`/account/orders/${order.id}`}
                        className="px-3.5 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 font-bold transition-colors"
                      >
                        View Details
                      </Link>

                      {order.status === 'delivered' && (
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF3B14] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reorder</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            type="cart"
            title="No orders found"
            description="You don't have any orders matching this category."
            actionText="Explore Restaurants"
            onAction={() => navigate('/restaurants')}
          />
        )}
      </div>
    </AccountLayout>
  );
};
