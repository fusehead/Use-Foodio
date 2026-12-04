import React from 'react';
import { GpsStatusNotice } from '../../components/rider/GpsStatusNotice';
import { Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { Button } from '../../components/common/Button';
import {
  Bike,
  Store,
  MapPin,
  Clock,
  DollarSign,
  Flame,
  CheckCircle2,
  X,
  ArrowRight,
  Radio,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const RiderDeliveriesPage: React.FC = () => {
  const {
    riderStatus,
    toggleOnlineStatus,
    availableRequests,
    acceptDelivery,
    declineDelivery,
    activeDelivery,
  } = useRider();

  const navigate = useNavigate();
  const isOnline = riderStatus === 'online';

  const handleAccept = (id: string) => {
    const ok = acceptDelivery(id);
    if (ok) {
      navigate('/rider/active-delivery');
    }
  };

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
                Available Delivery Requests
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FF3B14]/20 border border-[#FF3B14]/40 text-[#FF5E1E] text-xs font-black">
                {availableRequests.length} Available
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Real-time delivery orders dispatched in your selected Bangladesh service zones.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-neutral-200/80 text-neutral-500 text-xs font-bold">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-600'}`}></span>
              <span>{isOnline ? 'Live Dispatch' : 'Offline'}</span>
            </div>

            {!isOnline && (
              <Button
                variant="primary"
                size="sm"
                onClick={toggleOnlineStatus}
                className="shadow-md shadow-[#FF3B14]/20 cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5 mr-1" />
                <span>Go Online</span>
              </Button>
            )}
          </div>
        </div>

        {/* OFFLINE NOTICE */}
        {!isOnline && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center justify-between gap-3 text-rose-700 text-xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                You are currently <strong>Offline</strong>. Switch status to Online to accept new delivery dispatches.
              </span>
            </div>
            <button
              type="button"
              onClick={toggleOnlineStatus}
              className="px-3 py-1 font-bold bg-rose-500 text-white rounded-lg text-xs hover:bg-rose-600 transition-colors shrink-0 cursor-pointer"
            >
              Go Online
            </button>
          </div>
        )}

        {/* ACTIVE DELIVERY WARNING */}
        {activeDelivery && (
          <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-2xl flex items-center justify-between gap-3 text-orange-200 text-xs">
            <div className="flex items-center gap-2.5">
              <Bike className="w-4 h-4 text-orange-600 shrink-0" />
              <span>
                You have an ongoing trip (Order #{activeDelivery.orderId}). Complete your current dropoff before starting another trip.
              </span>
            </div>
            <Link
              to="/rider/active-delivery"
              className="px-3 py-1 font-bold bg-[#FF3B14] text-white rounded-lg text-xs hover:bg-orange-600 transition-colors shrink-0"
            >
              Resume Active
            </Link>
          </div>
        )}

        <GpsStatusNotice />

        {/* REQUESTS LIST */}
        {availableRequests.length === 0 ? (
          <div className="bg-white border border-neutral-200/80 rounded-3xl p-10 text-center space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="w-16 h-16 rounded-full bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto">
              <Bike className="w-8 h-8" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="text-base font-bold text-neutral-900">No requests right now</h3>
              <p className="text-xs text-neutral-500">
                You're in the queue. New orders from restaurants near you (2 km first, wider if nobody takes an order) will ring here. Stay online with location on.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {availableRequests.map(req => (
              <div
                key={req.id}
                className="bg-white border border-neutral-200/80 hover:border-neutral-300 rounded-3xl p-5 sm:p-6 transition-all space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]"
              >
                {/* Top Request Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/80 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-orange-600 bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/20">
                      Trip ID: {req.id}
                    </span>
                    <span className="text-neutral-500">•</span>
                    <span className="text-neutral-500">Order #{req.orderId}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-full text-[11px] ${
                        req.paymentMethod === 'cod'
                          ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                      }`}
                    >
                      {req.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid Online'}
                    </span>

                    {req.countdownSeconds && (
                      <span className="text-neutral-500 flex items-center gap-1 font-mono text-[11px]">
                        <Clock className="w-3 h-3 text-orange-600" />
                        <span>{req.countdownSeconds}s left</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Routing & Locations */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Pickup & Dropoff */}
                  <div className="md:col-span-7 space-y-3">
                    {/* Pickup */}
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-orange-500/20 text-orange-600 flex items-center justify-center shrink-0 mt-0.5">
                        <Store className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          Pickup Restaurant
                        </p>
                        <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                          {req.restaurant.name}
                        </h4>
                        <p className="text-xs text-neutral-500">{req.restaurant.address}</p>
                      </div>
                    </div>

                    {/* Dropoff */}
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          Customer Destination
                        </p>
                        <h4 className="text-sm font-bold text-neutral-900 mt-0.5">
                          {req.customer.area}
                        </h4>
                        <p className="text-xs text-neutral-500">Exact address and phone are shown after you accept.</p>
                      </div>
                    </div>
                  </div>

                  {/* Trip Distance & Time */}
                  <div className="md:col-span-2 p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70 text-center space-y-1">
                    <p className="text-[10px] text-neutral-500 uppercase font-bold">Est. Distance</p>
                    <p className="text-lg font-black text-neutral-900">{req.distanceKm} km</p>
                    <p className="text-[11px] text-neutral-500">~{req.estimatedTimeMinutes} mins</p>
                  </div>

                  {/* Earnings card */}
                  <div className="md:col-span-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70 text-right space-y-1">
                    <p className="text-[10px] text-neutral-500 uppercase font-bold">Your Earnings</p>
                    <p className="text-2xl font-black text-emerald-600">৳{req.earning.total}</p>
                    <p className="text-[10px] text-neutral-500">
                      Base ৳{req.earning.base} + Dist ৳{req.earning.distance} + Bonus ৳{req.earning.bonus}
                    </p>
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-neutral-200/80">
                  <Link
                    to={`/rider/deliveries/${req.id}`}
                    className="text-xs text-neutral-500 hover:text-neutral-900 flex items-center gap-1 transition-colors self-start sm:self-auto"
                  >
                    <span>View Map & Order Items</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => declineDelivery(req.id)}
                      className="px-4 py-2 text-xs font-bold text-neutral-500 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer w-1/3 sm:w-auto text-center"
                    >
                      Decline
                    </button>

                    <Button
                      variant="primary"
                      size="md"
                      disabled={!isOnline || !!activeDelivery}
                      onClick={() => handleAccept(req.id)}
                      className="flex-1 sm:flex-none shadow-md shadow-[#FF3B14]/20 justify-center cursor-pointer"
                    >
                      <Bike className="w-4 h-4 mr-1.5" />
                      <span>Accept Delivery</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </RiderLayout>
  );
};
