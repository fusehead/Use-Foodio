import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import {
  ArrowLeft,
  Clock,
  MapPin,
  CheckCircle2,
  Bike,
  AlertCircle,
  XCircle,
  Phone,
  Store,
  DollarSign,
  MessageSquare,
} from 'lucide-react';
import { RestaurantOrderStatus } from '../../types';
import { OrderChatPanel } from '../../components/chat/OrderChatPanel';
import { useOrderChat, RESTAURANT_QUICK_REPLIES } from '../../services/orderChat';

export const PartnerOrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById, updateOrderStatus, rejectOrder, restaurant } = usePartner();
  const navigate = useNavigate();

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('Item unavailable');

  const order = id ? getOrderById(id) : undefined;

  // Chat with the customer: open while the order is active (placed -> completed / cancelled)
  const [chatOpen, setChatOpen] = useState(false);
  const chatClosed = !order || order.status === 'cancelled' || order.status === 'completed';
  const chat = useOrderChat(order?.id, 'restaurant', !!order && !chatClosed, chatOpen, 'restaurant');

  if (!order) {
    return (
      <PartnerLayout>
        <EmptyState
          type="error"
          title="Order not found"
          description="We couldn't locate this order in your restaurant's active queue."
          actionText="Back to Orders"
          onAction={() => navigate('/partner/orders')}
        />
      </PartnerLayout>
    );
  }

  const timelineSteps: { key: RestaurantOrderStatus; label: string; desc: string }[] = [
    { key: 'new', label: 'Order Received', desc: 'Customer placed order online' },
    { key: 'accepted', label: 'Accepted', desc: 'Kitchen acknowledged order' },
    { key: 'preparing', label: 'Preparing', desc: 'Cooks preparing meal' },
    { key: 'ready', label: 'Ready for Pickup', desc: 'Packed and waiting at counter' },
    { key: 'picked_up', label: 'Handed to Rider', desc: 'Rider en route to delivery address' },
    { key: 'completed', label: 'Completed', desc: 'Delivered to customer' },
  ];

  const getStepState = (stepKey: RestaurantOrderStatus) => {
    if (order.status === 'cancelled') return 'cancelled';

    const orderHierarchy: RestaurantOrderStatus[] = [
      'new',
      'accepted',
      'preparing',
      'ready',
      'picked_up',
      'completed',
    ];

    const currentIndex = orderHierarchy.indexOf(order.status);
    const stepIndex = orderHierarchy.indexOf(stepKey);

    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'upcoming';
  };

  const handleAdvance = () => {
    switch (order.status) {
      case 'new':
        updateOrderStatus(order.id, 'accepted');
        break;
      case 'accepted':
        updateOrderStatus(order.id, 'preparing');
        break;
      case 'preparing':
        updateOrderStatus(order.id, 'ready');
        break;
      case 'ready':
        updateOrderStatus(order.id, 'picked_up');
        break;
      case 'picked_up':
        updateOrderStatus(order.id, 'completed');
        break;
    }
  };

  const handleConfirmReject = () => {
    rejectOrder(order.id, rejectReason);
    setRejectModalOpen(false);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/partner/orders"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Orders List</span>
          </Link>

          <span className="font-mono text-xs font-bold text-neutral-400">
            ID: {order.id}
          </span>
        </div>

        {/* Order Header Summary */}
        <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl sm:text-2xl font-extrabold font-mono text-neutral-900">
                #{order.id}
              </span>
              <span
                className={`text-xs uppercase font-extrabold px-3 py-0.5 rounded-full border ${
                  order.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : order.status === 'cancelled'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-orange-50 text-[#FF3B14] border-orange-200 animate-pulse'
                }`}
              >
                {order.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              Placed at {order.createdAt} • Payment: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid Online'}
            </p>
          </div>

          {/* Quick status button */}
          <div className="flex items-center gap-2">
            {order.status !== 'completed' && order.status !== 'cancelled' && (
              <>
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(true)}
                  className="px-3.5 py-2 text-xs font-bold border border-neutral-200 hover:bg-neutral-100 rounded-xl text-neutral-700 transition-colors cursor-pointer"
                >
                  Cancel Order
                </button>
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="px-5 py-2 bg-[#FF3B14] hover:bg-[#e02600] text-white text-xs font-extrabold rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  {order.status === 'new' && 'Accept Order ✓'}
                  {order.status === 'accepted' && 'Start Preparing 👨‍🍳'}
                  {order.status === 'preparing' && 'Mark Ready for Pickup 📦'}
                  {order.status === 'ready' && 'Hand to Rider 🚴'}
                  {order.status === 'picked_up' && 'Mark Completed ✓'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* ================= ORDER STATUS TIMELINE (SECTION 22) ================= */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          <h3 className="font-extrabold text-sm text-neutral-900 border-b border-neutral-100 pb-3">
            Kitchen Workflow Timeline
          </h3>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200">
            {timelineSteps.map((step, idx) => {
              const state = getStepState(step.key);

              return (
                <div key={step.key} className="relative flex items-start gap-4">
                  {/* Step bullet */}
                  <div
                    className={`absolute -left-6 top-0.5 w-4 h-4 rounded-full flex items-center justify-center ring-4 ring-white ${
                      state === 'completed'
                        ? 'bg-emerald-500 text-white'
                        : state === 'active'
                        ? 'bg-[#FF3B14] text-white ring-[#FF3B14]/20 ring-8 animate-pulse'
                        : 'bg-neutral-200'
                    }`}
                  >
                    {state === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                  </div>

                  <div>
                    <div
                      className={`text-xs font-bold leading-tight ${
                        state === 'active'
                          ? 'text-[#FF3B14] text-sm'
                          : state === 'completed'
                          ? 'text-neutral-900'
                          : 'text-neutral-400'
                      }`}
                    >
                      {step.label}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      {step.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {order.cancelReason && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mt-4">
              <strong>Order Cancelled:</strong> {order.cancelReason}
            </div>
          )}
        </div>

        {/* Customer & Delivery Address Card (Masked) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3">
            <h3 className="font-bold text-xs text-neutral-400 uppercase tracking-wider">
              Customer Information
            </h3>
            <div className="text-xs space-y-2 text-neutral-700">
              <div className="flex justify-between">
                <span className="text-neutral-500">Name:</span>
                <span className="font-bold text-neutral-900">{order.customer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Phone:</span>
                <span className="font-mono text-neutral-800">{order.customer.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Bangladesh Zone:</span>
                <span className="font-bold text-[#FF3B14]">{order.customer.area}</span>
              </div>
            </div>
            {!chatClosed && (
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <a
                  href={order.customer.phone ? `tel:${order.customer.phone.replace(/[^+\d]/g, '')}` : undefined}
                  aria-disabled={!order.customer.phone}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                    order.customer.phone ? 'bg-[#FF3B14] hover:bg-[#e03410] text-white' : 'bg-neutral-100 text-neutral-400 pointer-events-none'
                  }`}
                >
                  <Phone className="w-4 h-4" />
                  <span>Call customer</span>
                </a>
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="relative flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-white transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat</span>
                  {chat.unread > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF3B14] text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
                      {chat.unread > 9 ? '9+' : chat.unread}
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-3">
            <h3 className="font-bold text-xs text-neutral-400 uppercase tracking-wider">
              Delivery Address & Notes
            </h3>
            <div className="text-xs space-y-2 text-neutral-700">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#FF3B14] shrink-0 mt-0.5" />
                <span className="font-medium">{order.customer.address}</span>
              </div>
              {order.customer.instructions && (
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900">
                  <strong>Special Kitchen Request:</strong> {order.customer.instructions}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Ordered Dishes Table */}
        <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] space-y-4">
          <h3 className="font-extrabold text-sm text-neutral-900 border-b border-neutral-100 pb-3">
            Ordered Dishes ({order.items.length})
          </h3>

          <div className="divide-y divide-neutral-100 text-xs">
            {order.items.map(it => (
              <div key={it.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img loading="lazy" decoding="async"
                    src={it.image}
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0"
                  />
                  <div>
                    <div className="font-bold text-neutral-900 text-sm">
                      {it.name}
                    </div>
                    <div className="text-neutral-400">
                      Unit price: ৳{it.price}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono text-sm font-extrabold text-neutral-900">
                    {it.quantity} × ৳{it.price} = ৳{it.quantity * it.price}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Calculation Summary */}
          <div className="pt-4 border-t border-neutral-200/80 space-y-2 text-xs">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal:</span>
              <span className="font-bold">৳{order.subtotal}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount / Promo:</span>
                <span>-৳{order.discount}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-600">
              <span>Delivery Fee (Customer Paid):</span>
              <span className="font-bold">৳{order.deliveryFee}</span>
            </div>
            <div className="pt-2 border-t border-neutral-100 flex justify-between font-extrabold text-base text-neutral-900">
              <span>Total Bill:</span>
              <span className="text-[#FF3B14]">৳{order.total}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 space-y-4 animate-scaleIn">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-bold text-base text-neutral-900">
                Cancel Order #{order.id}?
              </h3>
            </div>
            <p className="text-xs text-neutral-500">
              Please specify the reason for cancelling this order.
            </p>

            <div className="space-y-2 text-xs">
              {[
                'Restaurant too busy',
                'Item unavailable',
                'Restaurant temporarily closed',
                'Other kitchen emergency',
              ].map(reason => (
                <label
                  key={reason}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="rejectReason"
                    value={reason}
                    checked={rejectReason === reason}
                    onChange={() => setRejectReason(reason)}
                    className="text-[#FF3B14] focus:ring-[#FF3B14]"
                  />
                  <span className="font-medium text-neutral-800">{reason}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRejectModalOpen(false)}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmReject}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Confirm Cancellation
              </Button>
            </div>
          </div>
        </div>
      )}
      <OrderChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        orderId={order.id}
        role="restaurant"
        thread="restaurant"
        myName={restaurant.name || 'Restaurant'}
        otherName={order.customer.name || 'Customer'}
        otherSubtitle={`Order #${order.id}`}
        messages={chat.messages}
        loadError={chat.error}
        theme="light"
        quickReplies={RESTAURANT_QUICK_REPLIES}
        closedReason={order.status === 'cancelled' ? 'This order was cancelled, so the chat is closed.' : order.status === 'completed' ? 'This order is complete, so the chat is closed.' : undefined}
      />
    </PartnerLayout>
  );
};
