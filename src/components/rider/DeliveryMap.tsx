import React from 'react';
import { Navigation, Info, ExternalLink } from 'lucide-react';
import { LeafletMap, MapMarker } from '../maps/LeafletMap';
import { coordsForArea } from '../../services/orderSync';
import { useRoadRoute } from '../../services/routing';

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
  /** The rider's own live position (active delivery only) */
  riderLocation?: { lat: number; lng: number } | null;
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
  riderLocation,
}) => {
  const isEnRouteCustomer =
    currentStep === 'HEADING_TO_CUSTOMER' || currentStep === 'ARRIVED_AT_CUSTOMER' || currentStep === 'PICKED_UP';
  const live = !!riderLocation;

  const p = pickup || coordsForArea(restaurantArea);
  const d = dropoff || coordsForArea(customerArea);
  const target = isEnRouteCustomer ? d : p;

  // Road route: from the rider to where they must go next; before the rider shares GPS, pickup -> dropoff
  const roadFrom = riderLocation || p;
  const roadTo = riderLocation ? target : d;
  const road = useRoadRoute(roadFrom, roadTo, currentStep !== 'DELIVERED');

  const markers: MapMarker[] = [
    { ...p, label: restaurantName, kind: 'restaurant' },
    { ...d, label: `Customer (${customerArea})`, kind: 'customer' },
    ...(riderLocation ? [{ ...riderLocation, label: 'You', kind: 'rider' as const }] : []),
  ];

  const shownKm = live && road ? road.distanceKm : distanceKm;
  const shownMin = live && road ? road.durationMin : estimatedMinutes;
  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}&travelmode=driving`;

  return (
    <div className="relative w-full rounded-3xl overflow-hidden border border-neutral-200 bg-[#E8ECEF] shadow-inner">
      <div className="relative h-72 sm:h-96 w-full overflow-hidden">
        <LeafletMap
          markers={markers}
          route={road?.points}
          routeStyle={road ? 'road' : 'dashed'}
          defaultFollow={live}
        />
        <div className="absolute top-3 left-3 z-[500] bg-white/95 rounded-xl px-3 py-1.5 shadow text-[11px] font-bold text-neutral-800 flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-[#FF3B14]" />
          {isEnRouteCustomer ? 'Heading to customer' : 'Heading to restaurant'}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-neutral-200 text-xs">
        <span className="text-neutral-500 font-semibold">{live ? 'Left to go' : 'Distance'}</span>
        <span className="text-[#FF3B14] font-extrabold text-sm">{shownKm} km</span>
        <span className="text-neutral-500 font-semibold">ETA</span>
        <span className="font-bold text-neutral-900">{shownMin} mins</span>
      </div>

      <a
        href={navUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 px-4 py-3 bg-[#FF3B14] text-white text-sm font-extrabold active:bg-[#E02600]"
      >
        <ExternalLink className="w-4 h-4" />
        {isEnRouteCustomer ? 'Navigate to customer (Google Maps)' : 'Navigate to restaurant (Google Maps)'}
      </a>

      <div className="px-4 py-2 bg-neutral-50 border-t border-neutral-200 flex items-center gap-1.5 text-[10px] text-neutral-500">
        <Info className="w-3.5 h-3.5 text-neutral-500" />
        Map by OpenStreetMap. Route and time are estimates; customer pin is approximate to the delivery area.
      </div>
    </div>
  );
};
