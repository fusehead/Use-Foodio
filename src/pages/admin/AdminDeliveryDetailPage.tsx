import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminStatusBadge } from '../../components/admin/AdminStatusBadge';
import { AssignRiderModal } from '../../components/admin/AdminModals';
import { LeafletMap, MapMarker } from '../../components/maps/LeafletMap';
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
import { useOrderPhone } from '../../services/orderContact';

export const AdminDeliveryDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { deliveries, orders, assignRiderToOrder } = useAdmin();

  const delivery = deliveries.find(d => d.id === id || d.deliveryNumber === id);
  const order = delivery ? orders.find(o => o.id === delivery.orderId) : undefined;
  const customerPhone = useOrderPhone(order?.id, order?.customer.phone);
  const markers: MapMarker[] = [];
  if (delivery) {
    const c = delivery.coordinates;
    if (c.restaurant.lat) markers.push({ lat: c.restaurant.lat, lng: c.restaurant.lng, label: delivery.restaurantName, kind: 'restaurant' });
    if (c.rider) markers.push({ lat: c.rider.lat, lng: c.rider.lng, label: delivery.riderName || 'Rider', kind: 'rider' });
    if (c.customer.lat) markers.push({ lat: c.customer.lat, lng: c.customer.lng, label: delivery.customerName, kind: 'customer' });
  }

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
    if (!number) {
      setCallNotice(`No phone number is saved for the ${label.toLowerCase()}.`);
      setTimeout(() => setCallNotice(null), 3500);
      return;
    }
    window.location.href = `tel:${number.replace(/[^+\d]/g, '')}`;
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
                Distance: <strong className="text-white">{delivery.distanceKm ? `${delivery.distanceKm} km` : 'not known (no map pin)'}</strong>
              </div>
              <div className="text-neutral-500">•</div>
              <div className="text-neutral-400">
                Status: <strong className="text-white">{delivery.status.replace(/_/g, ' ')}</strong>
              </div>
            </div>
          </div>

          {/* Real map: restaurant, customer pin and the rider's live GPS (only the points that really exist) */}
          <div className="relative h-80 sm:h-96 w-full bg-neutral-950 overflow-hidden">
            {markers.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-neutral-500 px-6 text-center">
                No map points yet: the customer did not pin a location and the restaurant has no exact pin.
              </div>
            ) : (
              <LeafletMap markers={markers} showRoute={markers.length > 1} routeStyle="dashed" className="w-full h-full" />
            )}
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
              <span className="text-neutral-400">{order?.restaurant.phone || '-'}</span>
              <button
                type="button"
                onClick={() => handleCall('Restaurant', order?.restaurant.phone || '')}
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
                  <span className="text-neutral-400">{delivery.riderPhone || '-'}</span>
                  <button
                    type="button"
                    onClick={() => handleCall('Rider', delivery.riderPhone || '')}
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
              <span className="text-neutral-400">{customerPhone || '-'}</span>
              <button
                type="button"
                onClick={() => handleCall('Customer', customerPhone || '')}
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
