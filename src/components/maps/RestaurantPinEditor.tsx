import React, { useState } from 'react';
import { Save, Wand2, CheckCircle2 } from 'lucide-react';
import { AddressPinPicker } from './AddressPinPicker';
import { parseLatLng, isInBangladesh } from '../../services/mapLinks';
import { geocodeAddressBariKoi } from '../../services/barikoiService';
import { updateRestaurant } from '../../services/restaurantStorage';
import { radiusFor } from '../../services/delivery';
import { districtOf } from '../../data/bangladeshLocations';
import type { Restaurant } from '../../types';

interface Props {
  restaurant: Restaurant;
  onSaved?: () => void;
}

/** Set a restaurant's exact map pin and delivery radius. Used by the admin and by the restaurant partner. */
export const RestaurantPinEditor: React.FC<Props> = ({ restaurant, onSaved }) => {
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    typeof restaurant.lat === 'number' && typeof restaurant.lng === 'number' ? { lat: restaurant.lat, lng: restaurant.lng } : null
  );
  const [radius, setRadius] = useState(String(radiusFor(restaurant)));
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [finding, setFinding] = useState(false);

  const applyPaste = () => {
    const p = parseLatLng(paste);
    if (!p) {
      setMsg({ ok: false, text: 'Could not read a location. Paste "lat, lng" or a long Google Maps link (not a short maps.app.goo.gl link).' });
      return;
    }
    setPin(p);
    setMsg({ ok: true, text: 'Pin moved. Check it on the map, then Save.' });
  };

  const findFromAddress = async () => {
    setFinding(true);
    setMsg(null);
    try {
      const pt = await geocodeAddressBariKoi(restaurant.address, districtOf(restaurant.area));
      if (pt && isInBangladesh(pt)) {
        setPin({ lat: pt.lat, lng: pt.lng });
        setMsg({ ok: true, text: 'Found from the address. This can be a little off: check the pin on the map, drag it onto the shop, then Save.' });
      } else {
        setMsg({ ok: false, text: 'Could not find this address. Tap the map or paste the location.' });
      }
    } finally {
      setFinding(false);
    }
  };

  const save = () => {
    if (!pin) {
      setMsg({ ok: false, text: 'Please set the pin first.' });
      return;
    }
    const r = Number(radius);
    if (!(r > 0 && r <= 50)) {
      setMsg({ ok: false, text: 'Delivery radius must be between 0.5 and 50 km.' });
      return;
    }
    updateRestaurant(restaurant.id, { lat: pin.lat, lng: pin.lng, deliveryRadiusKm: r, pinVerified: true });
    setMsg({ ok: true, text: 'Saved. Customers and riders now use this exact location.' });
    onSaved?.();
  };

  return (
    <div className="space-y-3 text-neutral-800">
      <AddressPinPicker district={restaurant.area} value={pin} onChange={setPin} />
      <div className="flex gap-2">
        <input
          value={paste}
          onChange={e => setPaste(e.target.value)}
          placeholder="Paste Google Maps link or 24.1345, 90.7167"
          className="flex-1 px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3B14]"
        />
        <button type="button" onClick={applyPaste} className="px-3 py-2 text-xs font-bold rounded-xl bg-neutral-900 text-white">
          Use
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={findFromAddress}
          disabled={finding}
          className="flex items-center gap-1.5 text-xs font-bold text-[#FF3B14] disabled:opacity-60"
        >
          <Wand2 className="w-3.5 h-3.5" /> {finding ? 'Finding...' : 'Find from address'}
        </button>
        <label className="flex items-center gap-2 text-xs font-semibold">
          Delivery radius (km)
          <input
            value={radius}
            onChange={e => setRadius(e.target.value)}
            inputMode="decimal"
            className="w-16 px-2 py-1 text-xs border border-neutral-300 rounded-lg"
          />
        </label>
        {pin && (
          <span className="text-[11px] text-neutral-500">
            {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
          </span>
        )}
      </div>
      {msg && (
        <p className={`text-xs font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
          {msg.ok && <CheckCircle2 className="inline w-3.5 h-3.5 mr-1" />}
          {msg.text}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[#FF3B14] text-white"
      >
        <Save className="w-3.5 h-3.5" /> Save location
      </button>
    </div>
  );
};
