import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { AssignRiderModal } from '../../components/admin/AdminModals';
import {
  ArrowLeft,
  Navigation,
  MapPin,
  Bike,
  Store,
  User,
  Phone,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

export const AdminDeliveryDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { deliveries, orders, assignRiderToOrder } = useAdmin();

  const delivery = deliveries.find(d => d.id === id || d.deliveryNumber === id);
  const order = delivery ? orders.find(o => o.id === delivery.orderId) : undefined;

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [callNotice, setCallNotice] = useState<string | null>(null);

  if (!delivery) {
    return (
      <AdminLayout>
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center max-w-lg mx-auto my-12">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Delivery Not Found</h2>
          <p className="text-xs text-neutral-400 mb-6">
            The delivery identifier "{id}" does not exist in the dispatch system.
          </p>
          <Link
            to="/admin/deliveries"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Deliveries
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const handleAssignRider = (riderId: string) => {
    assignRiderToOrder(delivery.orderId, riderId);
    setIsAssignOpen(false);
  };

  const handleCall = (label: string, number: string) => {
    setCallNotice(`Calling ${label} (${number})... [Simulated Admin Hotline]`);
    setTimeout(() => setCallNotice(null), 3500);
  };

  const isDelayed = delivery.healthStatus === 'Delayed';
  const isProblem = delivery.healthStatus === 'Problem';

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin/deliveries')}
              className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-white">{delivery.deliveryNumber}</h1>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    delivery.healthStatus === 'On Time'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : delivery.healthStatus === 'Delayed'
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  }`}
                >
                  {delivery.healthStatus}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Order <Link to={`/admin/orders/${delivery.orderId}`} className="text-orange-400 font-bold hover:underline">#{delivery.orderId}</Link> • Dispatched via {delivery.customerArea}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAssignOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-md shadow-[#FF3B14]/20"
            >
              <Bike className="w-4 h-4" />
              {delivery.riderName ? 'Reassign Rider' : 'Assign Rider'}
            </button>
          </div>
        </div>

        {/* Operational Status Banner */}
        {callNotice && (
          <div className="p-3 bg-neutral-800 border border-neutral-700 rounded-2xl text-xs font-bold text-white flex items-center gap-2 animate-in fade-in">
            <Phone className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>{callNotice}</span>
          </div>
        )}

        {/* ================= SECTION 25: LIVE DELIVERY MONITOR (MAP-STYLE) ================= */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
          <div className="p-4 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3 bg-neutral-950/70">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <h2 className="text-sm font-bold text-white">Live Operations Map View</h2>
              <span className="text-[11px] text-neutral-400 font-normal">({delivery.customerArea})</span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 text-neutral-300">
                <span className={`w-2.5 h-2.5 rounded-full ${isDelayed ? 'bg-amber-400' : isProblem ? 'bg-rose-500' : 'bg-emerald-400'}`} />
                <span className="font-bold">
                  {isDelayed ? '🟡 Delayed' : isProblem ? '🔴 Problem' : '🟢 On Time'}
                </span>
              </div>
              <div className="text-neutral-500">•</div>
              <div className="text-neutral-400">
                Distance: <strong className="text-white">{delivery.distanceKm || '3.2'} km</strong>
              </div>
              <div className="text-neutral-500">•</div>
              <div className="text-neutral-400">
                ETA: <strong className="text-white">{delivery.estimatedMinutes || '25'} min</strong>
              </div>
            </div>
          </div>

          {/* Interactive Illustrative Map */}
          <div className="relative h-80 sm:h-96 w-full bg-neutral-950 overflow-hidden select-none">
            {/* SVG Grid and Roads Illustration */}
            <svg className="w-full h-full object-cover opacity-60" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#262626" strokeWidth="1" />
                </pattern>
                <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="50%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#FF3B14" />
                </linearGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#gridPattern)" />

              {/* Major Roads / River Curves representing Bangladesh */}
              <path
                d="M -50 180 Q 200 120 400 240 T 900 150"
                fill="none"
                stroke="#172554"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 50 320 Q 250 280 500 160 T 950 200"
                fill="none"
                stroke="#374151"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 150 -20 Q 280 200 650 380"
                fill="none"
                stroke="#404040"
                strokeWidth="6"
                strokeDasharray="8 6"
              />

              {/* Delivery Path from Restaurant to Customer */}
              <path
                d="M 180 140 Q 340 190 520 180 T 720 220"
                fill="none"
                stroke="url(#routeGrad)"
                strokeWidth="4"
                strokeDasharray="6 4"
                className="animate-pulse"
              />
            </svg>

            {/* Marker 1: Restaurant */}
            <div
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
              style={{ left: '22%', top: '38%' }}
            >
              <div className="relative">
                <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-lg shadow-sky-500/30 border-2 border-white">
                  <Store className="w-5 h-5" />
                </div>
                <div className="absolute top-11 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-black/90 border border-neutral-700 text-[10px] font-bold text-white whitespace-nowrap shadow-md">
                  🍽️ {delivery.restaurantName}
                </div>
              </div>
            </div>

            {/* Marker 2: Courier / Rider */}
            <div
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 group cursor-pointer transition-all duration-700"
              style={{ left: '52%', top: '50%' }}
            >
              <div className="relative">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-xl shadow-emerald-500/40 border-2 border-white animate-bounce">
                  <Bike className="w-6 h-6" />
                </div>
                <div className="absolute top-12 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-black/90 border border-emerald-500/50 text-[10px] font-bold text-emerald-400 whitespace-nowrap shadow-md">
                  🛵 {delivery.riderName || 'Waiting Rider'}
                </div>
              </div>
            </div>

            {/* Marker 3: Customer Drop-off */}
            <div
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
              style={{ left: '80%', top: '58%' }}
            >
              <div className="relative">
                <div className="w-10 h-10 rounded-2xl bg-[#FF3B14] text-white flex items-center justify-center shadow-lg shadow-[#FF3B14]/30 border-2 border-white">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="absolute top-11 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-black/90 border border-neutral-700 text-[10px] font-bold text-white whitespace-nowrap shadow-md">
                  📍 {delivery.customerName}
                </div>
              </div>
            </div>

            {/* Production GPS Notice (MANDATORY REQUIREMENT) */}
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto px-3 py-1.5 bg-neutral-900/90 border border-neutral-700 backdrop-blur-md rounded-xl text-[10px] text-neutral-300 font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span>
                <strong>Operational Simulation:</strong> Live GPS integration will be connected in production. Demo markers illustrate real-time dispatch routing.
              </span>
            </div>
          </div>
        </div>

        {/* Triple Card Breakdown: Restaurant, Rider, Customer */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Restaurant Card */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider">
                <Store className="w-4 h-4" /> Pick-up Point
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 font-bold">
                Merchant
              </span>
            </div>

            <div>
              <h3 className="text-base font-bold text-white">{delivery.restaurantName}</h3>
              <p className="text-xs text-neutral-400 mt-1 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-neutral-500 shrink-0 mt-0.5" />
                {delivery.restaurantAddress || 'College Road, Bangladesh'}
              </p>
            </div>

            <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs">
              <span className="text-neutral-400">+880 1711-000000</span>
              <button
                type="button"
                onClick={() => handleCall('Restaurant', '+880 1711-000000')}
                className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
              >
                <Phone className="w-3 h-3 text-sky-400" /> Call
              </button>
            </div>
          </div>

          {/* Rider Card */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                <Bike className="w-4 h-4" /> Assigned Courier
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                Fleet
              </span>
            </div>

            {delivery.riderName ? (
              <>
                <div>
                  <h3 className="text-base font-bold text-white">{delivery.riderName}</h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    Vehicle: <span className="capitalize font-semibold text-neutral-300">Motorcycle</span> (DH-HA-1234)
                  </p>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Rating: ★ <strong className="text-amber-400">4.9</strong>
                  </p>
                </div>

                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs">
                  <span className="text-neutral-400">{delivery.riderPhone || '+880 1712-334455'}</span>
                  <button
                    type="button"
                    onClick={() => handleCall('Rider', delivery.riderPhone || '+880 1712-334455')}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3 text-emerald-400" /> Call
                  </button>
                </div>
              </>
            ) : (
              <div className="py-4 text-center space-y-3">
                <p className="text-xs text-amber-400 font-bold">No Rider Assigned Yet</p>
                <button
                  type="button"
                  onClick={() => setIsAssignOpen(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black transition-colors cursor-pointer"
                >
                  Dispatch Available Rider
                </button>
              </div>
            )}
          </div>

          {/* Customer Card */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2 text-[#FF3B14] font-bold text-xs uppercase tracking-wider">
                <User className="w-4 h-4" /> Drop-off Destination
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FF3B14]/10 text-[#FF3B14] border border-[#FF3B14]/20 font-bold">
                Customer
              </span>
            </div>

            <div>
              <h3 className="text-base font-bold text-white">{delivery.customerName}</h3>
              <p className="text-xs text-neutral-400 mt-1 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-neutral-500 shrink-0 mt-0.5" />
                {delivery.customerAddress}
              </p>
            </div>

            <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs">
              <span className="text-neutral-400">+880 1711-223344</span>
              <button
                type="button"
                onClick={() => handleCall('Customer', '+880 1711-223344')}
                className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
              >
                <Phone className="w-3 h-3 text-[#FF3B14]" /> Call
              </button>
            </div>
          </div>
        </div>

        {/* Dispatch Timeline Milestones */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white">Delivery Lifecycle & Timeline</h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Order Placed</p>
              <p className="font-bold text-white mt-1">12:30 PM</p>
              <span className="text-[10px] text-emerald-400 font-semibold">Completed</span>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Restaurant Accepted</p>
              <p className="font-bold text-white mt-1">12:33 PM</p>
              <span className="text-[10px] text-emerald-400 font-semibold">Prepared in kitchen</span>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Rider Picked Up</p>
              <p className="font-bold text-white mt-1">
                {delivery.status === 'ASSIGNED' ? 'Waiting Pickup' : '12:48 PM'}
              </p>
              <span className="text-[10px] text-sky-400 font-semibold">In Transit</span>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-2xl">
              <p className="text-[10px] text-neutral-500 font-bold uppercase">Customer Handover</p>
              <p className="font-bold text-white mt-1">
                {delivery.status === 'DELIVERED' ? '1:10 PM' : 'Estimated 1:12 PM'}
              </p>
              <span className="text-[10px] text-neutral-400 font-semibold">
                {delivery.status === 'DELIVERED' ? 'Completed' : 'Pending'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <AssignRiderModal
        isOpen={isAssignOpen}
        orderNumber={delivery.orderId}
        orderArea={delivery.customerArea}
        onAssign={handleAssignRider}
        onCancel={() => setIsAssignOpen(false)}
      />
    </AdminLayout>
  );
};
