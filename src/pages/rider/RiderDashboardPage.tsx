import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRider } from '../../context/RiderContext';
import { RiderLayout } from '../../components/rider/RiderLayout';
import { RiderStatusBadge } from '../../components/rider/RiderStatusBadge';
import { GpsStatusNotice } from '../../components/rider/GpsStatusNotice';
import { Button } from '../../components/common/Button';
import { localDateKey } from '../../services/riderEarnings';
import {
  Bike,
  Navigation,
  DollarSign,
  TrendingUp,
  Star,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Flame,
  Radio,
  ChevronRight,
  Phone,
  Store,
  ShieldAlert,
} from 'lucide-react';

export const RiderDashboardPage: React.FC = () => {
  const {
    profile,
    riderStatus,
    toggleOnlineStatus,
    availableRequests,
    activeDelivery,
    deliveryHistory,
    earningsHistory,
    acceptDelivery,
    declineDelivery,
  } = useRider();

  const navigate = useNavigate();

  // Metrics calculation
  const todayKey = localDateKey();
  const todaysRecords = earningsHistory.filter(e => e.date === todayKey);
  const completedToday = todaysRecords.length;
  const todayEarnings = todaysRecords.reduce((sum, e) => sum + e.total, 0);

  const topAvailable = availableRequests[0];

  return (
    <RiderLayout>
      <div className="space-y-6">
        {/* Welcome & Status Bar */}
        <div className="bg-gradient-to-br from-white via-white to-orange-50/70 border border-neutral-200/80 rounded-3xl p-5 sm:p-6 text-neutral-900 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_rgba(255,59,20,0.07)] relative overflow-hidden">
          <div
            className="absolute -right-10 -bottom-10 w-60 h-60 bg-[#FF3B14]/10 rounded-full blur-2xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                  {profile.area ? `${profile.area} Fleet` : 'Foodio Fleet'}
                </span>
                <span className="text-neutral-600">•</span>
                <span className="text-xs text-neutral-500">ID: {profile.id}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
                Welcome back, {profile.name}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500">
                Vehicle: <span className="text-neutral-700">{profile.vehicleModel}</span> ({profile.vehicleNumber})
              </p>
            </div>

            {/* Online Toggle Switch */}
            <div className="flex items-center gap-3 bg-white/80 p-2.5 rounded-2xl border border-neutral-200/80">
              <div className="text-right">
                <p className="text-xs font-bold text-neutral-900 capitalize">
                  {riderStatus === 'online'
                    ? 'Online & Ready'
                    : riderStatus === 'on_delivery'
                    ? 'On Active Delivery'
                    : 'Offline'}
                </p>
                <p className="text-[10px] text-neutral-500">
                  {riderStatus === 'online'
                    ? 'Receiving orders'
                    : riderStatus === 'offline'
                    ? 'Not receiving requests'
                    : 'Dispatch locked'}
                </p>
              </div>

              <button
                type="button"
                onClick={toggleOnlineStatus}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#FF3B14] ${
                  riderStatus === 'online' || riderStatus === 'on_delivery'
                    ? 'bg-emerald-500'
                    : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform shadow-md ${
                    riderStatus === 'online' || riderStatus === 'on_delivery'
                      ? 'translate-x-7'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <GpsStatusNotice />

        {/* ACTIVE DELIVERY LIVE ALERT BANNER */}
        {activeDelivery && (
          <div className="bg-gradient-to-r from-orange-600 via-[#FF3B14] to-red-600 rounded-3xl p-5 sm:p-6 text-white shadow-xl shadow-[#FF3B14]/20 animate-pulse">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                  <Navigation className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/25 text-[11px] font-black uppercase tracking-wider mb-1">
                    <span>ACTIVE ORDER #{activeDelivery.orderId}</span>
                  </div>
                  <h3 className="text-lg font-black leading-tight">
                    {(activeDelivery.status === 'ACCEPTED' || activeDelivery.status === 'HEADING_TO_PICKUP') &&
                      `Heading to ${activeDelivery.restaurant.name}`}
                    {activeDelivery.status === 'ARRIVED_AT_RESTAURANT' &&
                      `At Restaurant — Waiting for Pickup`}
                    {(activeDelivery.status === 'PICKED_UP' || activeDelivery.status === 'HEADING_TO_CUSTOMER') &&
                      `En Route to Customer (${activeDelivery.customer.area})`}
                    {activeDelivery.status === 'ARRIVED_AT_CUSTOMER' &&
                      `At Customer Doorstep — Handover pending`}
                  </h3>
                  <p className="text-xs text-orange-100 mt-0.5">
                    Customer: {activeDelivery.customer.name} • Earn: ৳{activeDelivery.earning.total}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => navigate('/rider/active-delivery')}
                  className="bg-white text-[#FF3B14] hover:bg-orange-50 font-black border-none shadow-lg cursor-pointer"
                >
                  <Navigation className="w-4 h-4 mr-1.5" />
                  <span>Resume Live Navigation</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* INCOMING REQUEST HIGHLIGHT (IF AVAILABLE) */}
        {!activeDelivery && topAvailable && (
          <div className="bg-white border-2 border-orange-500/80 rounded-3xl p-5 sm:p-6 text-neutral-900 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200/80">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping" />
                <span className="text-xs font-black uppercase tracking-wider text-orange-600">
                  New Delivery Request Alert
                </span>
              </div>
              <span className="text-xs font-bold bg-neutral-100 px-2 py-0.5 rounded-full text-neutral-600">
                {availableRequests.length} available in zone
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div>
                <p className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider">
                  Pickup Restaurant
                </p>
                <h4 className="text-base font-bold text-neutral-900 mt-0.5">
                  {topAvailable.restaurant.name}
                </h4>
                <p className="text-xs text-neutral-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span>{topAvailable.restaurant.area}</span>
                </p>
              </div>

              <div>
                <p className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider">
                  Customer Destination
                </p>
                <h4 className="text-base font-bold text-neutral-900 mt-0.5">
                  {topAvailable.customer.area}
                </h4>
                <p className="text-xs text-neutral-500 mt-1">
                  {topAvailable.distanceKm} km • ~{topAvailable.estimatedTimeMinutes} mins
                </p>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-start sm:items-center md:items-end lg:items-center justify-between gap-3 bg-neutral-50 p-3 rounded-2xl border border-neutral-200/80">
                <div>
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider">
                    You Will Earn
                  </p>
                  <p className="text-xl font-black text-emerald-600">
                    ৳{topAvailable.earning.total}
                  </p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => declineDelivery(topAvailable.id)}
                    className="px-3 py-2 text-xs font-bold text-neutral-500 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      acceptDelivery(topAvailable.id);
                      navigate('/rider/active-delivery');
                    }}
                    className="flex-1 sm:flex-none shadow-md shadow-[#FF3B14]/20 cursor-pointer"
                  >
                    Accept Trip
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* METRICS 4-GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {/* Metric 1 */}
          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-bold uppercase tracking-wider">Today's Earnings</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">৳{todayEarnings}</p>
            <p className="text-[11px] text-neutral-500 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span>Base + Distance + Bonuses</span>
            </p>
          </div>

          {/* Metric 2 */}
          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-bold uppercase tracking-wider">Completed Trips</span>
              <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center">
                <Bike className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">{completedToday}</p>
            <p className="text-[11px] text-neutral-500">
              Lifetime: <span className="text-neutral-600 font-bold">{profile.completedDeliveries}</span>
            </p>
          </div>

          {/* Metric 3 */}
          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-bold uppercase tracking-wider">Customer Rating</span>
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Star className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">{profile.rating > 0 ? profile.rating.toFixed(1) : '0'} ★</p>
            <p className="text-[11px] text-neutral-500">
              {profile.ratingCount ? `Based on ${profile.ratingCount} customer ${profile.ratingCount === 1 ? 'rating' : 'ratings'}` : 'No ratings yet'}
            </p>
          </div>

          {/* Metric 4 */}
          <div className="bg-white border border-neutral-200/80 p-4 sm:p-5 rounded-3xl space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-bold uppercase tracking-wider">Acceptance Rate</span>
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-900">96%</p>
            <p className="text-[11px] text-emerald-600">High priority dispatch status</p>
          </div>
        </div>

        {/* 4-STEP RIDER WORKFLOW REMINDER */}
        <div className="bg-white border border-neutral-200/80 p-5 sm:p-6 rounded-3xl space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-600">
              Standard Delivery Protocol
            </h3>
            <span className="text-xs text-neutral-500">Foodio Quality Assurance</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70">
              <span className="text-[11px] font-black text-orange-600">01</span>
              <h5 className="text-xs font-bold text-neutral-900 mt-1">Accept Request</h5>
              <p className="text-[11px] text-neutral-500 mt-0.5">Review restaurant & payout</p>
            </div>
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70">
              <span className="text-[11px] font-black text-orange-600">02</span>
              <h5 className="text-xs font-bold text-neutral-900 mt-1">Pick Up Order</h5>
              <p className="text-[11px] text-neutral-500 mt-0.5">Verify order # with kitchen</p>
            </div>
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70">
              <span className="text-[11px] font-black text-orange-600">03</span>
              <h5 className="text-xs font-bold text-neutral-900 mt-1">Safe Transit</h5>
              <p className="text-[11px] text-neutral-500 mt-0.5">Keep thermal pack upright</p>
            </div>
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70">
              <span className="text-[11px] font-black text-orange-600">04</span>
              <h5 className="text-xs font-bold text-neutral-900 mt-1">Doorstep Handover</h5>
              <p className="text-[11px] text-neutral-500 mt-0.5">Collect cash & confirm app</p>
            </div>
          </div>
        </div>

        {/* QUICK SHORTCUTS & SIMULATOR BUTTONS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/rider/deliveries"
            className="p-5 bg-white hover:bg-neutral-100 border border-neutral-200/80 rounded-3xl transition-all group flex items-center justify-between shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]"
          >
            <div>
              <div className="flex items-center gap-2">
                <Bike className="w-5 h-5 text-orange-600" />
                <h4 className="font-bold text-neutral-900 group-hover:text-orange-400 transition-colors">
                  Available Requests
                </h4>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                {availableRequests.length} pending orders waiting in Bangladesh
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-neutral-600 group-hover:text-neutral-900 transition-colors" />
          </Link>

          <Link
            to="/rider/earnings"
            className="p-5 bg-white hover:bg-neutral-100 border border-neutral-200/80 rounded-3xl transition-all group flex items-center justify-between shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]"
          >
            <div>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-neutral-900 group-hover:text-emerald-400 transition-colors">
                  Earnings Breakdown
                </h4>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                View weekly statements & payout status
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-neutral-600 group-hover:text-neutral-900 transition-colors" />
          </Link>

          {/* Real-time Dispatch Hub Card */}
          <div className="p-5 bg-white border border-neutral-200/80 rounded-3xl flex items-center justify-between shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
            <div>
              <div className="flex items-center gap-2">
                <Radio className={`w-5 h-5 ${riderStatus === 'online' ? 'text-emerald-400 animate-pulse' : 'text-neutral-500'}`} />
                <h4 className="font-bold text-neutral-900">Live Dispatch Network</h4>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                {riderStatus === 'online' ? 'Listening for real-time customer orders in Bangladesh' : 'Switch status to Online above to receive orders'}
              </p>
            </div>
            <Link
              to="/rider/deliveries"
              className="px-3.5 py-1.5 text-xs font-bold bg-[#FF3B14] hover:bg-[#e03410] text-white rounded-xl transition-colors cursor-pointer"
            >
              Requests ({availableRequests.length})
            </Link>
          </div>
        </div>

        {/* RECENT DELIVERIES PREVIEW */}
        <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)]">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-neutral-900">Recent Trips Today</h3>
            <Link
              to="/rider/history"
              className="text-xs text-orange-600 hover:text-orange-300 font-bold flex items-center gap-1"
            >
              <span>View Full History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {deliveryHistory.slice(0, 4).map(d => (
              <div
                key={d.id}
                className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 text-orange-600">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-neutral-900">{d.restaurant.name}</h4>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          d.status === 'DELIVERED'
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-rose-500/10 text-rose-600'
                        }`}
                      >
                        {d.status === 'DELIVERED' ? 'Delivered' : 'Cancelled'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Dropoff: {d.customer.area} • {d.distanceKm} km • Order #{d.orderId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-neutral-200/80">
                  <div className="text-right">
                    <p className="text-xs text-neutral-500">Earned</p>
                    <p className="text-sm font-bold text-emerald-600">
                      ৳{d.status === 'DELIVERED' ? d.earning.total : 0}
                    </p>
                  </div>
                  <Link
                    to={`/rider/deliveries/${d.id}`}
                    className="p-2 rounded-xl bg-white hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </RiderLayout>
  );
};
