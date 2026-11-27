import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AccountLayout } from '../../components/account/AccountLayout';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { RateRiderCard } from '../../components/account/RateRiderCard';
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

export const OrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById } = useAuth();
  const { addToCart, setIsCartOpen } = useCart();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const order = id ? getOrderById(id) : undefined;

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

  return (
    <AccountLayout>
      <div className="space-y-6">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-1.5 text-xs text-neutral-400 font-medium">
          <Link to="/account/orders" className="hover:text-neutral-900 transition-colors">
            My Orders
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-neutral-900 font-semibold">Order #{order.id}</span>
        </div>

        {/* Top Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-neutral-400">Order</span>
              <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
                #{order.id}
              </h1>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  order.status === 'delivered'
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/60'
                    : isActive
                    ? 'bg-orange-50 text-[#FF3B14] border border-orange-200/60'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </span>
            </div>
            <p className="text-xs text-neutral-500 mt-1">Placed on {order.createdAt}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isActive && (
              <Button
                variant="primary"
                size="sm"
                icon={<Bike className="w-4 h-4" />}
                onClick={() => navigate(`/account/orders/${order.id}/track`)}
              >
                Track Live Order
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              icon={downloadSuccess ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Download className="w-4 h-4" />}
              loading={downloading}
              onClick={handleDownloadReceipt}
            >
              {downloadSuccess ? 'Receipt Saved!' : 'Download Receipt'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleReorder}
            >
              Reorder
            </Button>
          </div>
        </div>

        <RateRiderCard order={order} />

        {/* Two-Column Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Ordered Items (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-neutral-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              <Store className="w-4 h-4 text-[#FF3B14]" />
              <span>Items from {order.restaurantName}</span>
            </div>

            <div className="divide-y divide-neutral-100">
              {order.items.map(ci => (
                <div key={ci.item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={ci.item.image}
                      alt={ci.item.name}
                      className="w-14 h-14 rounded-xl object-cover border border-neutral-100 shrink-0"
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
                <span>Total Paid</span>
                <span className="text-[#FF3B14] text-base">৳{order.total}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Delivery & Payment Details (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Delivery Address Card */}
            <div className="bg-white rounded-3xl p-6 border border-neutral-200/90 shadow-xs space-y-3">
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
                  <span>{order.deliveryAddress.phone}</span>
                </div>
              </div>
            </div>

            {/* Payment Info Card */}
            <div className="bg-white rounded-3xl p-6 border border-neutral-200/90 shadow-xs space-y-3">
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
                  <span>Payment status confirmed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AccountLayout>
  );
};
