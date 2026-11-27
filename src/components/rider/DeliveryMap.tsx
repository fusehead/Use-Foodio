import React from 'react';
import { Navigation, Info } from 'lucide-react';
import { LeafletMap, MapMarker } from '../maps/LeafletMap';
import { coordsForArea } from '../../services/orderSync';

interface DeliveryMapProps {
  restaurantName: string;
  restaurantArea: string;
  customerArea: string;
  distanceKm: number;
  estimatedMinutes: number;
  currentStep:
    | 'HEADING_TO_PICKUP'
    | 'ARRIVED_AT_RESTAURANT'
    | 'PICKED_UP'
    | 'HEADING_TO_CUSTOMER'
    | 'ARRIVED_AT_CUSTOMER'
    | 'DELIVERED'
    | string;
  pickup?: { lat: number; lng: number };
  dropoff?: { lat: number; lng: number };
}

export const DeliveryMap: React.FC<DeliveryMapProps> = ({
  restaurantName,
  restaurantArea,
  customerArea,
  distanceKm,
  estimatedMinutes,
  currentStep,
  pickup,
  dropoff,
}) => {
  const isEnRouteCustomer =
    currentStep === 'HEADING_TO_CUSTOMER' || currentStep === 'ARRIVED_AT_CUSTOMER';

  const p = pickup || coordsForArea(restaurantArea);
  const d = dropoff || coordsForArea(customerArea);

  const markers: MapMarker[] = [
    { ...p, label: restaurantName, kind: 'restaurant' },
    { ...d, label: `Customer (${customerArea})`, kind: 'customer' },
  ];

  return (
    <div className="relative w-full rounded-3xl overflow-hidden border border-neutral-200 bg-[#E8ECEF] shadow-inner">
      <div className="relative h-64 sm:h-80 w-full overflow-hidden">
        <LeafletMap markers={markers} />
        <div className="absolute top-3 left-3 z-[500] bg-white/95 rounded-xl px-3 py-1.5 shadow text-[11px] font-bold text-neutral-800 flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-[#FF3B14]" />
          {isEnRouteCustomer ? 'Heading to customer' : 'Heading to restaurant'}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-neutral-200 text-xs">
        <span className="text-neutral-500 font-semibold">Distance</span>
        <span className="text-[#FF3B14] font-extrabold text-sm">{distanceKm} km</span>
        <span className="text-neutral-500 font-semibold">ETA</span>
        <span className="font-bold text-neutral-900">{estimatedMinutes} mins</span>
      </div>

      <div className="px-4 py-2 bg-neutral-50 border-t border-neutral-200 flex items-center gap-1.5 text-[10px] text-neutral-500">
        <Info className="w-3.5 h-3.5 text-neutral-400" />
        Map by OpenStreetMap. Pins are approximate to the delivery area.
      </div>
    </div>
  );
};
