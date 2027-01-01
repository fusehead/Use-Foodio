import { doc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '../../services/firebase';
import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { AssignRiderModal, ConfirmModal } from '../../components/admin/AdminModals';
import { OrderLifecycleStatus } from '../../types/admin';
import {
  ArrowLeft,
  ShoppingBag,
  Store,
  Bike,
  User,
  Phone,
  MapPin,
  CheckCircle2,
  Clock,
  DollarSign,
  AlertTriangle,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { useOrderPhone } from '../../services/orderContact';

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrderById, updateOrderStatus, assignRiderToOrder } = useAdmin();
  const navigate = useNavigate();

  const order = id ? getOrderById(id) : undefined;
  // the customer's number is private (orders/{id}/private/contact); admin / staff can read it
  const customerPhone = useOrderPhone(order?.id, order?.customer.phone);

  // Send a cancelled order back to the restaurant as a new order. The rider is chosen again afterwards.
  const reopen = async () => {
    if (!order || !window.confirm('Send this order to the restaurant again?')) return;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'PENDING',
        restaurantStatus: 'new',
        deliveryStatus: 'NONE',
        autoCancelled: false,
        refundDue: false,
        cancelReason: deleteField(),
        cancelledBy: deleteField(),
        cancelledAt: deleteField(),
        'timeline.cancelled': deleteField(),
        'timeline.cancellationReason': deleteField(),
        rider: deleteField(),
        riderId: deleteField(),
        updatedAt: Date.now(),
      });
    } catch (e: any) {
      window.alert('Could not reopen the order: ' + (e?.message || e));
    }
  };
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [callModal, setCallModal] = useState<{ open: boolean; target: string; phone: string }>({
    open: false,
    target: '',
    phone: '',
  });

  if (!order) {
    return (
      <AdminLayout>
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-10 text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-neutral-500 mx-auto" />
          <h2 className="text-lg font-bold text-white">Order Not Found</h2>
          <p className="text-xs text-neutral-400">Order ID "{id}" does not exist in operational records.</p>
          <Link
            to="/admin/orders"
            className="inline-flex px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold"
          >
            &larr; Back to Orders
          </Link>
        </div>
      </AdminLayout>
    );
  }

  // Lifecycle steps in order
  const lifecycleSteps = [
    { key: 'PENDING', label: 'Order Placed', time: order.timeline.placed },
    { key: 'CONFIRMED', label: 'Merchant Accepted', time: order.timeline.accepted },
    { key: 'PREPARING', label: 'Cooking in Kitchen', time: order.timeline.preparing },
    { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup', time: order.timeline.ready },
    { key: 'ASSIGNED', label: 'Rider Assigned', time: order.timeline.assigned },
    { key: 'PICKED_UP', label: 'Food Picked Up', time: order.timeline.pickedUp },
    { key: 'DELIVERED', label: 'Delivered to Gate', time: order.timeline.delivered },
  ];

  const getStepIndex = (status: OrderLifecycleStatus) => {
    switch (status) {
      case 'PENDING': return 0;
      case 'CONFIRMED': return 1;
      case 'PREPARING': return 2;
      case 'READY_FOR_PICKUP': return 3;
      case 'ASSIGNED': return 4;
      case 'PICKED_UP': return 5;
      case 'OUT_FOR_DELIVERY': return 5;
      case 'DELIVERED': return 6;
      case 'CANCELLED': return -1;
      default: return 0;
    }
  };

  const currentStepIdx = getStepIndex(order.status);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Back & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Orders</span>
          </Link>

          <div className="flex items-center gap-3">
            <AdminStatusBadge status={order.status} size="md" />

            {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel Order
              </button>
            )}
            {order.status === 'CANCELLED' && order.paymentStatus !== 'Refunded' && (
              <button
                type="button"
                onClick={reopen}
                className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold cursor-pointer"
              >
                Reopen Order
              </button>
            )}
          </div>
        </div>

        {/* Order Title Banner */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">{order.orderNumber}</h1>
              <span className="text-xs font-mono text-neutral-400">ID: {order.id}</span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Placed on {order.createdAt} • Delivery Area:{' '}
              <strong className="text-white">{order.customer.area}</strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!order.rider && order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
              <button
                type="button"
                onClick={() => setAssignModalOpen(true)}
                className="px-4 py-2 bg-[#FF3B14] hover:bg-[#e03410] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-[#FF3B14]/20 cursor-pointer"
              >
                <Bike className="w-4 h-4" />
                <span>Assign Fleet Rider</span>
              </button>
            )}
          </div>
        </div>

        {/* 7-STAGE PROGRESSION TIMELINE */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
            Operational Lifecycle Progress
          </h2>

          {order.status === 'CANCELLED' ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-400 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Order Cancelled at{' '}
                  {order.cancelledAtMs
                    ? new Date(order.cancelledAtMs).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' })
                    : order.timeline.cancelled || 'System'}
                </span>
              </div>
              <p className="text-rose-300">
                Reason: {order.cancelReason || order.timeline.cancellationReason || 'Admin operational override'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
              {lifecycleSteps.map((step, idx) => {
                const isPast = idx < currentStepIdx;
                const isCurrent = idx === currentStepIdx;

                return (
                  <div
                    key={step.key}
                    className={`p-3 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'bg-[#FF3B14]/15 border-[#FF3B14] shadow-sm'
                        : isPast
                        ? 'bg-neutral-950 border-emerald-500/40 text-emerald-400'
                        : 'bg-neutral-950 border-neutral-800/80 opacity-40 text-neutral-500'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span>Step {idx + 1}</span>
                      {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      {isCurrent && <span className="w-2 h-2 rounded-full bg-[#FF3B14] animate-ping" />}
                    </div>
                    <p className="text-xs font-bold text-white mt-1">{step.label}</p>
                    <p className="text-[10px] text-neutral-400 mt-0.5">{step.time || 'Pending'}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3-COLUMN PARTNERS & CUSTOMER GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Customer Card */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-400 uppercase font-bold tracking-wider">
              <span className="flex items-center gap-1.5 text-purple-400">
                <User className="w-4 h-4" />
                <span>Customer</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setCallModal({
                    open: true,
                    target: order.customer.name,
                    phone: customerPhone,
                  })
                }
                className="text-[11px] text-orange-400 hover:underline font-bold"
              >
                Call
              </button>
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">{order.customer.name}</h3>
              <p className="text-xs font-mono text-neutral-400 mt-0.5">{customerPhone || '-'}</p>
              <p className="text-xs text-neutral-400 mt-1">{order.deliveryAddress}</p>
            </div>
            <Link
              to={`/admin/customers/${order.customer.id}`}
              className="text-xs text-neutral-400 hover:text-white font-semibold inline-block pt-1"
            >
              View customer profile &rarr;
            </Link>
          </div>

          {/* Restaurant Card */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-400 uppercase font-bold tracking-wider">
              <span className="flex items-center gap-1.5 text-sky-400">
                <Store className="w-4 h-4" />
                <span>Restaurant</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setCallModal({
                    open: true,
                    target: order.restaurant.name,
                    phone: order.restaurant.phone,
                  })
                }
                className="text-[11px] text-orange-400 hover:underline font-bold"
              >
                Call
              </button>
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">{order.restaurant.name}</h3>
              <p className="text-xs font-mono text-neutral-400 mt-0.5">{order.restaurant.phone}</p>
              <p className="text-xs text-neutral-400 mt-1">{order.restaurant.address}</p>
            </div>
            <Link
              to={`/admin/restaurants/${order.restaurant.id}`}
              className="text-xs text-neutral-400 hover:text-white font-semibold inline-block pt-1"
            >
              View merchant page &rarr;
            </Link>
          </div>

          {/* Rider Card */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-400 uppercase font-bold tracking-wider">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Bike className="w-4 h-4" />
                <span>Assigned Fleet Rider</span>
              </span>
              {order.rider && (
                <button
                  type="button"
                  onClick={() =>
                    setCallModal({
                      open: true,
                      target: order.rider!.name,
                      phone: order.rider!.phone,
                    })
                  }
                  className="text-[11px] text-orange-400 hover:underline font-bold"
                >
                  Call
                </button>
              )}
            </div>
            {order.rider ? (
              <div>
                <h3 className="font-bold text-white text-sm">{order.rider.name}</h3>
                <p className="text-xs font-mono text-neutral-400 mt-0.5">{order.rider.phone}</p>
                <p className="text-xs text-neutral-400 mt-1 capitalize">
                  Vehicle: {order.rider.vehicleType}{' '}
                  {order.rider.vehicleNumber ? `(${order.rider.vehicleNumber})` : ''} • ★ {order.rider.rating > 0 ? order.rider.rating : 'New'}
                </p>
                <Link
                  to={`/admin/riders/${order.rider.id}`}
                  className="text-xs text-neutral-400 hover:text-white font-semibold inline-block pt-2"
                >
                  View rider details &rarr;
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-neutral-500 italic">No rider assigned yet.</p>
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(true)}
                  className="w-full py-2 bg-neutral-800 hover:bg-neutral-750 text-neutral-200 text-xs font-bold rounded-xl"
                >
                  + Assign Available Rider
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ORDER ITEMS & PAYMENT BREAKDOWN */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Items Table */}
          <div className="lg:col-span-8 bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
              Ordered Meal Items ({order.items.length})
            </h2>

            <div className="divide-y divide-neutral-800 text-xs">
              {order.items.map(item => (
                <div key={item.id} className="py-3 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="font-bold text-white">
                      <span className="text-orange-400 mr-2">{item.quantity}x</span>
                      {item.name}
                    </p>
                    <p className="text-[11px] text-neutral-500">Unit price: ৳{item.price}</p>
                  </div>
                  <span className="font-bold text-white">৳{item.total}</span>
                </div>
              ))}
            </div>

            {order.notes && (
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-300">
                <span className="font-bold text-orange-400 mr-1.5">Special Instructions:</span>
                <span>{order.notes}</span>
              </div>
            )}
          </div>

          {/* Payment & Financial Ledger */}
          <div className="lg:col-span-4 bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
              Financial Summary
            </h2>

            <div className="space-y-2 text-xs divide-y divide-neutral-800/80">
              <div className="flex items-center justify-between text-neutral-400 pb-1">
                <span>Subtotal</span>
                <span className="text-white">৳{order.subtotal}</span>
              </div>
              <div className="flex items-center justify-between text-neutral-400 py-1">
                <span>Delivery Fee</span>
                <span className="text-white">৳{order.deliveryFee}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex items-center justify-between text-emerald-400 py-1 font-bold">
                  <span>Promotional Discount</span>
                  <span>-৳{order.discount}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm font-black text-white pt-2">
                <span>Total Amount</span>
                <span className="text-emerald-400 text-base">৳{order.total}</span>
              </div>
            </div>

            <div className="p-3.5 bg-neutral-950 rounded-2xl border border-neutral-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Payment Gateway:</span>
                <span className="font-mono font-bold text-white">{order.paymentMethod}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Payment Status:</span>
                <span
                  className={`font-bold ${
                    order.paymentStatus === 'Paid'
                      ? 'text-emerald-400'
                      : order.paymentStatus === 'Refunded'
                      ? 'text-purple-400'
                      : order.paymentStatus === 'Cancelled'
                      ? 'text-neutral-400'
                      : 'text-amber-400'
                  }`}
                >
                  {order.paymentStatus}
                </span>
              </div>
              {order.paymentStatus === 'Refunded' && (
                <div className="mt-2 p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-[11px] text-purple-200 space-y-0.5">
                  <div>
                    Refunded <strong>৳{(order.refundAmount ?? order.total).toLocaleString()}</strong>
                    {order.refundMethod ? ` via ${order.refundMethod}` : ''}
                    {order.refundReference ? ` (${order.refundReference})` : ''}
                  </div>
                  {order.refundReason && <div>Reason: {order.refundReason}</div>}
                  {order.refundedAt && (
                    <div className="text-purple-300/70">
                      {new Date(order.refundedAt).toLocaleString()}
                      {order.refundedBy ? ` · by ${order.refundedBy}` : ''}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Assign Rider Modal */}
      <AssignRiderModal
        isOpen={assignModalOpen}
        orderNumber={order.orderNumber}
        orderArea={order.customer.area}
        onAssign={riderId => assignRiderToOrder(order.id, riderId)}
        onCancel={() => setAssignModalOpen(false)}
      />

      {/* Cancel Order Confirm Modal */}
      <ConfirmModal
        isOpen={cancelModalOpen}
        title="Cancel Order"
        message={`Are you sure you want to cancel order ${order.orderNumber}?`}
        confirmLabel="Confirm Cancellation"
        confirmVariant="danger"
        onConfirm={() => {
          updateOrderStatus(order.id, 'CANCELLED', 'Admin operational override cancellation');
          setCancelModalOpen(false);
        }}
        onCancel={() => setCancelModalOpen(false)}
      />

      {/* Call dialog (opens the phone dialer) */}
      {callModal.open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto animate-pulse">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Direct Operational Dial</h4>
              <p className="text-xs text-neutral-400 mt-1">{callModal.target}</p>
              <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">{callModal.phone}</p>
            </div>
            {callModal.phone && (
              <a
                href={`tel:${callModal.phone}`}
                className="block w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold text-center"
              >
                Call now
              </a>
            )}
            <button
              type="button"
              onClick={() => setCallModal({ open: false, target: '', phone: '' })}
              className="w-full py-2 bg-neutral-800 hover:bg-neutral-750 text-white rounded-xl text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
