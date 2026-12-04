import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { DeliveryMap } from '../../components/rider/DeliveryMap';
import { Button } from '../../components/common/Button';
import { OrderChatPanel } from '../../components/chat/OrderChatPanel';
import { useOrderChat } from '../../services/orderChat';
import {
  Bike,
  Store,
  MapPin,
  Clock,
  DollarSign,
  Phone,
  Navigation,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ArrowRight,
  ShieldAlert,
  X,
  Package,
  MessageCircle,
} from 'lucide-react';

export const RiderActiveDeliveryPage: React.FC = () => {
  const {
    activeDelivery,
    advanceActiveDelivery,
    cancelActiveDelivery,
    availableRequests,
    acceptDelivery,
    profile,
    riderPos: myPos,
    gpsState,
  } = useRider();

  const navigate = useNavigate();

  const [callModal, setCallModal] = useState<{
    open: boolean;
    name: string;
    phone: string;
    type: 'restaurant' | 'customer';
  }>({
    open: false,
    name: '',
    phone: '',
    type: 'customer',
  });

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Vehicle breakdown or flat tire');
  const [completedEarning, setCompletedEarning] = useState<number | null>(null);

  // The rider's live GPS (shared with the customer during the trip) now runs in RiderContext,
  // so it keeps working even when the rider opens another screen.
  const liveOrderId = activeDelivery?.orderId;

  // Chat with the customer for this delivery
  const [chatOpen, setChatOpen] = useState(false);
  const chat = useOrderChat(liveOrderId, 'rider', !!liveOrderId, chatOpen);

  const celebrationModal = (
    <>
      {completedEarning !== null && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-4 animate-in fade-in zoom-in duration-200 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <p className="text-xs uppercase font-bold text-emerald-600">Trip Completed!</p>
              <h3 className="text-2xl font-black text-neutral-900 mt-1">Great Job! 🎉</h3>
              <p className="text-xs text-neutral-500 mt-1">
                Your delivery has been confirmed and earnings credited to your wallet balance.
              </p>
            </div>

            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80">
              <p className="text-[10px] text-neutral-500 uppercase font-bold">Earnings Credited</p>
              <p className="text-3xl font-black text-emerald-600 mt-0.5">
                +৳{completedEarning}
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                setCompletedEarning(null);
                navigate('/rider/deliveries');
              }}
              className="w-full justify-center shadow-lg shadow-[#FF3B14]/20 cursor-pointer"
            >
              <span>Back to Available Deliveries</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>
        </div>
      )}
    </>
  );

  // If no active delivery
  if (!activeDelivery) {
    return (
      <RiderLayout>
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-8 sm:p-12 text-center space-y-5 max-w-2xl mx-auto my-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div className="w-16 h-16 rounded-full bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto">
            <Navigation className="w-8 h-8 text-neutral-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-neutral-900">
              No Active Delivery in Progress
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
              You do not have an ongoing trip right now. Check available requests or simulate a live delivery dispatch.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/rider/deliveries">
              <Button variant="primary" size="md" className="shadow-lg shadow-[#FF3B14]/20 cursor-pointer">
                <Bike className="w-4 h-4 mr-1.5" />
                <span>Browse Available Requests ({availableRequests.length})</span>
              </Button>
            </Link>
          </div>
        </div>
        {celebrationModal}
      </RiderLayout>
    );
  }

  // Active delivery steps definition
  const steps = [
    { key: 'HEADING_TO_PICKUP', label: '1. Head to Merchant', sub: 'Drive to restaurant' },
    { key: 'ARRIVED_AT_RESTAURANT', label: '2. At Restaurant', sub: 'Waiting for kitchen' },
    { key: 'HEADING_TO_CUSTOMER', label: '3. En Route Customer', sub: 'Food in thermal pack' },
    { key: 'ARRIVED_AT_CUSTOMER', label: '4. At Customer Gate', sub: 'Handover & payment' },
  ];

  const currentStep = activeDelivery.status;

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
      case 'HEADING_TO_PICKUP':
        return 0;
      case 'ARRIVED_AT_RESTAURANT':
        return 1;
      case 'PICKED_UP':
      case 'HEADING_TO_CUSTOMER':
        return 2;
      case 'ARRIVED_AT_CUSTOMER':
        return 3;
      default:
        return 0;
    }
  };

  const stepIndex = getStepIndex(currentStep);

  const handleNextStep = () => {
    const earned = activeDelivery.earning.total;
    const wasLastStep = activeDelivery.status === 'ARRIVED_AT_CUSTOMER';
    const ok = advanceActiveDelivery();
    if (ok && wasLastStep) {
      setCompletedEarning(earned);
    }
  };

  const handleConfirmCancel = () => {
    cancelActiveDelivery(cancelReason);
    setCancelModalOpen(false);
    navigate('/rider/deliveries');
  };

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Top active banner */}
        <div className="bg-gradient-to-r from-orange-600 via-[#FF3B14] to-red-600 rounded-3xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                <Navigation className="w-6 h-6 text-white animate-spin" style={{ animationDuration: '6s' }} />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider bg-black/25 px-2 py-0.5 rounded-full">
                  Trip #{activeDelivery.id} • Order #{activeDelivery.orderId}
                </span>
                <h1 className="text-xl sm:text-2xl font-black mt-1">Live Delivery Navigator</h1>
                <p className="text-[11px] font-bold mt-0.5">
                  {gpsState === 'sharing' && '📡 Sharing your live location with the customer'}
                  {gpsState === 'denied' && '⚠️ Location blocked: allow location in your browser so the customer can track you'}
                  {gpsState === 'unsupported' && '⚠️ This device cannot share location'}
                  {gpsState === 'idle' && '📡 Waiting for GPS...'}
                </p>
                <p className="text-xs text-orange-100">
                  {stepIndex === 0 && `Proceed to ${activeDelivery.restaurant.name}`}
                  {stepIndex === 1 && `Verify order with counter staff`}
                  {stepIndex === 2 && `Delivering to ${activeDelivery.customer.area}`}
                  {stepIndex === 3 && `Arrived at customer location. Handover food.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="px-3 py-1.5 bg-black/30 hover:bg-black/50 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Report Issue / Cancel
              </button>
            </div>
          </div>
        </div>

        {/* 4-STAGE INTERACTIVE STEP PROGRESS BAR */}
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-4 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
            {steps.map((st, i) => {
              const isPast = i < stepIndex;
              const isCurrent = i === stepIndex;
              return (
                <div
                  key={st.key}
                  className={`p-3 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-[#FF3B14]/15 border-[#FF3B14] shadow-md shadow-[#FF3B14]/20'
                      : isPast
                      ? 'bg-neutral-50 border-emerald-500/40 opacity-80'
                      : 'bg-neutral-50 border-neutral-200/80 opacity-40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-neutral-500">Step {i + 1}</span>
                    {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    {isCurrent && <span className="w-2 h-2 rounded-full bg-[#FF3B14] animate-ping" />}
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900 mt-1">{st.label}</h4>
                  <p className="text-[10px] text-neutral-500 mt-0.5">{st.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Big Action Button To Advance Workflow */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleNextStep}
              className="w-full py-4 px-6 bg-gradient-to-r from-[#FF7A00] to-[#FF3B14] hover:from-orange-600 hover:to-red-600 text-white font-black text-sm sm:text-base rounded-2xl shadow-xl shadow-[#FF3B14]/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
            >
              {stepIndex === 0 && (
                <>
                  <Store className="w-5 h-5" />
                  <span>I HAVE ARRIVED AT RESTAURANT</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
              {stepIndex === 1 && (
                <>
                  <Package className="w-5 h-5" />
                  <span>CONFIRM FOOD PICKED UP & START TRANSIT</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
              {stepIndex === 2 && (
                <>
                  <MapPin className="w-5 h-5" />
                  <span>I HAVE ARRIVED AT CUSTOMER GATE</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
              {stepIndex === 3 && (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  <span>
                    COMPLETE DELIVERY{' '}
                    {activeDelivery.paymentMethod === 'cod' && `& COLLECT ৳${activeDelivery.total}`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* MAP & ROUTE */}
        <div className="space-y-2">
          <DeliveryMap
            restaurantName={activeDelivery.restaurant.name}
            restaurantArea={activeDelivery.restaurant.area}
            customerArea={activeDelivery.customer.area}
            distanceKm={activeDelivery.distanceKm}
            estimatedMinutes={activeDelivery.estimatedTimeMinutes}
            currentStep={activeDelivery.status}
            pickup={activeDelivery.pickup}
            dropoff={activeDelivery.dropoff}
            riderLocation={myPos}
          />
        </div>

        {/* DETAILS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Location & Contacts */}
          <div className="lg:col-span-7 space-y-6">
            {/* Cash on delivery notice banner */}
            {activeDelivery.paymentMethod === 'cod' ? (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-3xl text-amber-200 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <DollarSign className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="font-bold text-neutral-900 text-sm">
                      Cash Collection Required: ৳{activeDelivery.total}
                    </p>
                    <p className="text-[11px] text-amber-300/80">
                      Collect exact cash from customer before handing over the food package.
                    </p>
                  </div>
                </div>
                <span className="px-2 py-1 bg-amber-500/20 text-amber-700 rounded-lg font-black text-xs shrink-0">
                  COD
                </span>
              </div>
            ) : (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-3xl text-emerald-200 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-neutral-900 text-sm">Prepaid Online Order</p>
                    <p className="text-[11px] text-emerald-300/80">
                      No cash collection needed. Handover package directly.
                    </p>
                  </div>
                </div>
                <span className="px-2 py-1 bg-emerald-500/20 text-emerald-700 rounded-lg font-black text-xs shrink-0">
                  PAID
                </span>
              </div>
            )}

            {/* Restaurant Details */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
                  <Store className="w-4 h-4" />
                  <span>Restaurant (Pickup)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCallModal({
                      open: true,
                      name: activeDelivery.restaurant.name,
                      phone: activeDelivery.restaurant.phone,
                      type: 'restaurant',
                    })
                  }
                  className="px-3 py-1 bg-[#111418] hover:bg-neutral-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5 text-orange-600" />
                  <span>Call Kitchen</span>
                </button>
              </div>
              <h3 className="text-base font-bold text-neutral-900">{activeDelivery.restaurant.name}</h3>
              <p className="text-xs text-neutral-500">{activeDelivery.restaurant.address}</p>
            </div>

            {/* Customer Details */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>Customer (Dropoff)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCallModal({
                      open: true,
                      name: activeDelivery.customer.name,
                      phone: activeDelivery.customer.phone,
                      type: 'customer',
                    })
                  }
                  className="px-3 py-1 bg-[#111418] hover:bg-neutral-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Call Customer</span>
                </button>
              </div>
              <h3 className="text-base font-bold text-neutral-900">{activeDelivery.customer.name}</h3>
              <p className="text-xs text-neutral-500">{activeDelivery.customer.address}</p>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="relative w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat with customer</span>
                {chat.unread > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-white text-[#FF3B14] text-[10px] font-black flex items-center justify-center shadow">
                    {chat.unread > 9 ? '9+' : chat.unread}
                  </span>
                )}
              </button>
              {activeDelivery.customer.instructions && (
                <div className="p-3 bg-neutral-50 border border-neutral-200/80 rounded-2xl text-xs text-neutral-600">
                  <span className="font-bold text-orange-600 block mb-0.5">
                    Delivery Instructions:
                  </span>
                  <span>{activeDelivery.customer.instructions}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Items & Payout */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                Trip Earnings & Items
              </h3>

              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-neutral-500 uppercase font-bold">You will earn</p>
                  <p className="text-2xl font-black text-emerald-600">
                    ৳{activeDelivery.earning.total}
                  </p>
                </div>
                <div className="text-right text-[11px] text-neutral-500">
                  <p>Base: ৳{activeDelivery.earning.base}</p>
                  <p>Distance: ৳{activeDelivery.earning.distance}</p>
                  <p>Bonus: ৳{activeDelivery.earning.bonus}</p>
                </div>
              </div>

              {/* Items in package */}
              <div>
                <p className="text-xs font-bold text-neutral-500 mb-2">Package Items:</p>
                <div className="divide-y divide-neutral-200 text-xs">
                  {activeDelivery.items.map((it, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between">
                      <span className="text-neutral-900">
                        <strong className="text-orange-600 mr-2">{it.quantity}x</strong>
                        {it.name}
                      </span>
                      <span className="text-neutral-500">৳{it.price * it.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER CHAT */}
      <OrderChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        orderId={activeDelivery.orderId}
        role="rider"
        myName={profile?.name || 'Rider'}
        otherName={activeDelivery.customer.name || 'Customer'}
        otherSubtitle={`Customer · Order #${activeDelivery.orderId}`}
        messages={chat.messages}
        loadError={chat.error}
        theme="dark"
      />

      {/* CALL MODAL */}
      {callModal.open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto animate-pulse">
              <Phone className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs uppercase font-bold text-neutral-500">Call</p>
              <h4 className="text-lg font-bold text-neutral-900 mt-1">{callModal.name}</h4>
              <p className="text-sm font-mono text-emerald-600 mt-0.5">{callModal.phone}</p>
            </div>
            <p className="text-xs text-neutral-500">
              Customer phone masking is active to protect client privacy in Bangladesh.
            </p>
            {callModal.phone && (
              <a
                href={`tel:${callModal.phone.replace(/[^\d+]/g, '')}`}
                className="block w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold"
              >
                Call {callModal.phone}
              </a>
            )}
            <Button
              variant="dark"
              size="md"
              onClick={() => setCallModal({ ...callModal, open: false })}
              className="w-full justify-center"
            >
              Close
            </Button>
          </div>
        </div>
      )}

      {/* CANCEL TRIP REASON MODAL */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Cancel Active Delivery</span>
              </div>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="text-neutral-500 hover:text-neutral-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Please select a verified reason for cancellation. Frequent cancellations may affect your dispatch acceptance score.
            </p>

            <div className="space-y-2 text-xs">
              {[
                'Vehicle breakdown or flat tire',
                'Restaurant kitchen delayed > 30 minutes',
                'Customer unreachable after multiple calls',
                'Customer requested cancellation',
                'Severe weather or road blockage in Bangladesh',
              ].map(reason => (
                <label
                  key={reason}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    cancelReason === reason
                      ? 'border-rose-500/50 bg-rose-500/10 text-neutral-900'
                      : 'border-neutral-200/80 bg-neutral-50 text-neutral-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    checked={cancelReason === reason}
                    onChange={() => setCancelReason(reason)}
                    className="text-rose-500 focus:ring-rose-500"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-neutral-500 hover:text-neutral-900"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition-colors cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {celebrationModal}
    </RiderLayout>
  );
};
