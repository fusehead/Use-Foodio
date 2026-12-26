import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Button } from '../../components/common/Button';
import { IS_APP } from '../../appMode';
import { EmptyState } from '../../components/common/EmptyState';
import { RateRiderCard } from '../../components/account/RateRiderCard';
import { RateRestaurantCard } from '../../components/account/RateRestaurantCard';
import {
  Store,
  MapPin,
  CreditCard,
  Download,
  RotateCcw,
  Bike,
  CheckCircle2,
  ChevronRight,
  Phone,
} from 'lucide-react';
import { useOrderPhone } from '../../services/orderContact';

export const OrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById } = useAuth();
  const { addToCart, setIsCartOpen } = useCart();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const order = id ? getOrderById(id) : undefined;
  const deliveryPhone = useOrderPhone(order?.id, order?.deliveryAddress?.phone);

  if (!order) {
    return (
      <AccountLayout>
        <EmptyState
          type="error"
          title="Order not found"
          description="We couldn't locate this order in your Foodio account history."
          actionText="Back to My Orders"
          onAction={() => navigate('/account/orders')}
        />
      </AccountLayout>
    );
  }

  const isActive =
    order.status === 'received' ||
    order.status === 'preparing' ||
    order.status === 'picked_up' ||
    order.status === 'on_the_way';

  const handleReorder = () => {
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

  const handleDownloadReceipt = () => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    }, 1000);
  };

  const STATUS_LABEL: Record<string, string> = {
    received: 'Order placed',
    preparing: 'Preparing',
    picked_up: 'Picked up',
    on_the_way: 'On the way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  const STATUS_EMOJI: Record<string, string> = {
    received: '🧾', preparing: '👨‍🍳', picked_up: '📦', on_the_way: '🛵', delivered: '🎉', cancelled: '😕',
  };
  const statusLabel = STATUS_LABEL[order.status] || order.status;
  const heroEmoji = STATUS_EMOJI[order.status] || '🍽️';
  const heroBg =
    order.status === 'delivered'
      ? 'from-emerald-500 to-emerald-600'
      : order.status === 'cancelled'
      ? 'from-neutral-800 to-neutral-900'
      : 'from-[#FF3B14] to-[#FF7A00]';

  return (
    <AccountLayout>
      <div className="space-y-5">
        {/* Breadcrumb Navigation (website only) */}
        <div className={`items-center gap-1.5 text-xs text-neutral-400 font-medium ${IS_APP ? 'hidden' : 'flex'}`}>
          <Link to="/account/orders" className="hover:text-neutral-900 transition-colors">
            My Orders
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-neutral-900 font-semibold">Order #{order.id}</span>
        </div>

        {/* Status hero */}
        <div className={`fd-rise relative overflow-hidden rounded-3xl bg-gradient-to-br ${heroBg} text-white p-5 sm:p-7 shadow-[0_12px_30px_rgba(255,59,20,.18)]`}>
          <div className="absolute -right-10 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" aria-hidden="true" />
          <div className="absolute -left-12 -bottom-16 w-52 h-52 rounded-full bg-black/10 blur-2xl pointer-events-none" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest bg-white/20 backdrop-blur-xs rounded-full px-2.5 py-1">
                {isActive && (
                  <span className="relative flex w-2 h-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping" />
                    <span className="relative inline-flex rounded-full w-2 h-2 bg-white" />
                  </span>
                )}
                <span>{statusLabel}</span>
              </div>
              <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight">Order #{order.id}</h1>
              <p className="mt-1 text-xs sm:text-sm text-white/85 flex items-center gap-1.5 min-w-0">
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{order.restaurantName}</span>
              </p>
              <p className="mt-0.5 text-[11px] text-white/70">Placed {order.createdAt}</p>
            </div>
            <div className="fd-pop w-14 h-14 shrink-0 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center text-3xl">
              <span className={isActive ? 'fd-bob inline-block' : ''}>{heroEmoji}</span>
            </div>
          </div>

          <div className="relative mt-5 flex items-end justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">Total</div>
              <div className="text-3xl font-black tabular-nums leading-none mt-1">৳{order.total}</div>
            </div>
            {isActive && (
              <button
                type="button"
                onClick={() => navigate(`/account/orders/${order.id}/track`)}
                className="inline-flex items-center gap-1.5 bg-white text-[#FF3B14] text-xs font-extrabold rounded-xl px-4 py-2.5 shadow-lg active:scale-95 transition-transform"
              >
                <Bike className="w-4 h-4" />
                Track order
              </button>
            )}
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="w-4 h-4" />}
            onClick={handleReorder}
          >
            Reorder
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={downloadSuccess ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Download className="w-4 h-4" />}
            loading={downloading}
            onClick={handleDownloadReceipt}
          >
            {downloadSuccess ? 'Receipt saved!' : 'Receipt'}
          </Button>
        </div>

        <RateRestaurantCard order={order} />
        <RateRiderCard order={order} />

        {/* Two-Column Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Ordered Items (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-neutral-100 shadow-[0_6px_20px_rgba(17,20,24,.06)] space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              <Store className="w-4 h-4 text-[#FF3B14]" />
              <span>Items from {order.restaurantName}</span>
            </div>

            <div className="divide-y divide-neutral-100">
              {order.items.map(ci => (
                <div key={ci.item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img loading="lazy" decoding="async"
                      src={ci.item.image}
                      alt={ci.item.name}
                      className="w-14 h-14 rounded-2xl object-cover bg-neutral-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                        {ci.item.name}
                      </h4>
                      <div className="text-xs text-neutral-400 mt-0.5">
                        Qty: <strong>{ci.quantity}</strong> × ৳{ci.item.price}
                      </div>
                    </div>
                  </div>

                  <span className="text-xs sm:text-sm font-bold text-neutral-900 shrink-0">
                    ৳{ci.item.price * ci.quantity}
                  </span>
                </div>
              ))}
            </div>

            {/* Price Summary Breakdown */}
            <div className="pt-4 border-t border-neutral-100 space-y-2 text-xs text-neutral-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-neutral-900">৳{order.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="font-semibold text-neutral-900">
                  {order.deliveryFee === 0 ? 'FREE' : `৳${order.deliveryFee}`}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>-৳{order.discount}</span>
                </div>
              )}
              <div className="pt-2 border-t border-neutral-200 flex justify-between font-extrabold text-sm text-neutral-900">
                <span>{order.paymentMethod === 'cod' && order.status !== 'delivered' ? 'Total to pay' : 'Total'}</span>
                <span className="text-[#FF3B14] text-base">৳{order.total}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Delivery & Payment Details (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Delivery Address Card */}
            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-[0_6px_20px_rgba(17,20,24,.06)] space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-neutral-100 font-bold text-sm text-neutral-900">
                <MapPin className="w-4 h-4 text-[#FF3B14]" />
                <span>Delivery Destination</span>
              </div>

              <div className="text-xs space-y-1 text-neutral-600">
                <div className="font-bold text-neutral-900">{order.deliveryAddress.customerName}</div>
                <div>{order.deliveryAddress.address}</div>
                <div>{order.deliveryAddress.area}, Bangladesh</div>
                <div className="flex items-center gap-1.5 pt-1 text-neutral-500">
                  <Phone className="w-3.5 h-3.5 text-neutral-400" />
                  <span>{deliveryPhone}</span>
                </div>
              </div>
            </div>

            {/* Payment Info Card */}
            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-[0_6px_20px_rgba(17,20,24,.06)] space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-neutral-100 font-bold text-sm text-neutral-900">
                <CreditCard className="w-4 h-4 text-[#FF3B14]" />
                <span>Payment Information</span>
              </div>

              <div className="text-xs text-neutral-600 space-y-1">
                <div>
                  Payment Method:{' '}
                  <strong className="text-neutral-900">
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Online Payment (bKash/Cards)'}
                  </strong>
                </div>
                <div className="text-emerald-600 font-medium flex items-center gap-1 mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{order.paymentMethod === 'cod' && order.status !== 'delivered' ? 'Pay the rider when your food arrives' : 'Payment confirmed'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AccountLayout>
  );
};
