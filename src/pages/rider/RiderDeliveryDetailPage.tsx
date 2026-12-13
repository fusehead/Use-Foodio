import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { DeliveryMap } from '../../components/rider/DeliveryMap';
import { Button } from '../../components/common/Button';
import { getStoredRestaurants } from '../../services/restaurantStorage';
import {
  Store,
  MapPin,
  Clock,
  DollarSign,
  Phone,
  ArrowLeft,
  Navigation,
  CheckCircle2,
  Bike,
  ShieldCheck,
  Package,
  AlertCircle,
} from 'lucide-react';

export const RiderDeliveryDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    getDeliveryById,
    acceptDelivery,
    activeDelivery,
    riderStatus,
  } = useRider();

  const navigate = useNavigate();
  const delivery = id ? getDeliveryById(id) : undefined;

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

  if (!delivery) {
    return (
      <RiderLayout>
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-10 text-center space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <AlertCircle className="w-10 h-10 text-orange-600 mx-auto" />
          <h2 className="text-xl font-bold text-neutral-900">Delivery Not Found</h2>
          <p className="text-xs text-neutral-500">
            The requested delivery ID <span className="font-mono text-neutral-900">{id}</span> may have expired or was completed.
          </p>
          <Link to="/rider/deliveries">
            <Button variant="primary" size="md">
              Back to Deliveries
            </Button>
          </Link>
        </div>
      </RiderLayout>
    );
  }

  const isCurrentActive = activeDelivery?.id === delivery.id;
  const isAvailable = delivery.status === 'REQUESTED';

  const handleAccept = () => {
    const ok = acceptDelivery(delivery.id);
    if (ok) {
      navigate('/rider/active-delivery');
    }
  };

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Back & Top Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Link
            to="/rider/deliveries"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Deliveries</span>
          </Link>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                delivery.status === 'DELIVERED'
                  ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                  : delivery.status === 'CANCELLED'
                  ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                  : 'bg-orange-500/10 text-orange-600 border border-orange-500/20'
              }`}
            >
              Status: {delivery.status.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* MAP ROUTE PREVIEW */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500 px-1">
            <span className="font-bold text-neutral-900">Route Overview & Proximity</span>
            <span>
              {delivery.distanceKm} km • Est. {delivery.estimatedTimeMinutes} mins
            </span>
          </div>
          <DeliveryMap
            restaurantName={delivery.restaurant.name}
            restaurantArea={delivery.restaurant.area}
            customerArea={delivery.customer.area}
            distanceKm={delivery.distanceKm}
            estimatedMinutes={delivery.estimatedTimeMinutes}
            currentStep={delivery.status}
            pickup={delivery.pickup}
            dropoff={delivery.dropoff}
          />
        </div>

        {/* CORE DETAILS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Restaurant & Customer */}
          <div className="lg:col-span-7 space-y-6">
            {/* Restaurant Card */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600">
                  <Store className="w-4 h-4" />
                  <span>Pickup Location (Restaurant)</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCallModal({
                      open: true,
                      name: delivery.restaurant.name,
                      phone: delivery.restaurant.phone,
                      type: 'restaurant',
                    })
                  }
                  className="px-3 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-3 h-3 text-orange-600" />
                  <span>Call Merchant</span>
                </button>
              </div>

              <div>
                <h3 className="text-lg font-bold text-neutral-900">{delivery.restaurant.name}</h3>
                <p className="text-xs text-neutral-500 mt-1">{delivery.restaurant.address}</p>
                <p className="text-xs text-neutral-500 mt-0.5">Area: {delivery.restaurant.area}</p>
                {(() => {
                  const note = getStoredRestaurants().find(r => r.id === delivery.restaurant.id)?.riderNotes;
                  return note ? (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mt-2">
                      <strong>Note from the restaurant:</strong> {note}
                    </p>
                  ) : null;
                })()}
              </div>
            </div>

            {/* Customer Card */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
                  <MapPin className="w-4 h-4" />
                  <span>Dropoff Location (Customer)</span>
                </div>
                {delivery.customer.phone && (
                <button
                  type="button"
                  onClick={() =>
                    setCallModal({
                      open: true,
                      name: delivery.customer.name,
                      phone: delivery.customer.phone,
                      type: 'customer',
                    })
                  }
                  className="px-3 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-3 h-3 text-emerald-600" />
                  <span>Call Customer</span>
                </button>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold text-neutral-900">{delivery.customer.name || 'Customer'}</h3>
                <p className="text-xs text-neutral-500 mt-1">
                  {delivery.customer.address || 'Exact address and phone are shown after you accept.'}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">Area: {delivery.customer.area}</p>
              </div>

              {delivery.customer.instructions && (
                <div className="p-3 bg-neutral-50 border border-neutral-200/80 rounded-2xl text-xs text-neutral-600">
                  <span className="font-bold text-orange-600 block mb-0.5">
                    Customer Instructions:
                  </span>
                  <span>{delivery.customer.instructions}</span>
                </div>
              )}
            </div>

            {/* Package Items */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
                <Package className="w-4 h-4" />
                <span>Food Items in Order ({delivery.items.length})</span>
              </div>

              <div className="divide-y divide-neutral-200">
                {delivery.items.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="text-neutral-900">
                      <strong className="text-orange-600 mr-2">{item.quantity}x</strong>
                      {item.name}
                    </span>
                    <span className="text-neutral-500">৳{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Earnings & Payment Breakdown */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                Rider Payout Breakdown
              </h3>

              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-3">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Base Pickup Fee</span>
                  <span className="text-neutral-900">৳{delivery.earning.base}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Distance Pay ({delivery.distanceKm} km)</span>
                  <span className="text-neutral-900">৳{delivery.earning.distance}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Peak Demand Bonus</span>
                  <span className="text-neutral-900">৳{delivery.earning.bonus}</span>
                </div>
                <div className="pt-3 border-t border-neutral-200/80 flex items-center justify-between">
                  <span className="text-sm font-bold text-neutral-900">Total Trip Earnings</span>
                  <span className="text-2xl font-black text-emerald-600">
                    ৳{delivery.earning.total}
                  </span>
                </div>
              </div>

              {/* Payment method alert */}
              <div
                className={`p-4 rounded-2xl border ${
                  delivery.paymentMethod === 'cod'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-700'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700'
                } text-xs space-y-1`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" />
                  <span>
                    {delivery.paymentMethod === 'cod'
                      ? 'Cash on Delivery (Collect from Customer)'
                      : 'Digital Payment (No Cash Collection)'}
                  </span>
                </div>
                <p className="text-[11px] opacity-90">
                  {delivery.paymentMethod === 'cod'
                    ? `Collect exactly ৳${delivery.total} in cash before handing over food package.`
                    : 'Customer has paid online via bKash/Nagad. Hand over food without collecting money.'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-3">
                {isAvailable && (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleAccept}
                    className="w-full justify-center shadow-lg shadow-[#FF3B14]/20 cursor-pointer"
                  >
                    <Bike className="w-4 h-4 mr-1.5" />
                    <span>Accept This Delivery Now</span>
                  </Button>
                )}

                {isCurrentActive && (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate('/rider/active-delivery')}
                    className="w-full justify-center shadow-lg shadow-[#FF3B14]/20 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 mr-1.5" />
                    <span>Go to Active Navigation Workflow</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CALL DIALOG (opens the phone dialer) */}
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
            {callModal.phone ? (
              <a
                href={`tel:${callModal.phone.replace(/[^+\d]/g, '')}`}
                className="block w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                Call now
              </a>
            ) : (
              <p className="text-xs text-neutral-500">No phone number is saved for this contact.</p>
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
    </RiderLayout>
  );
};
