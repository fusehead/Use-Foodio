import React, { useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminCitySelect } from '../../components/admin/AdminCitySelect';
import { RestaurantPinEditor } from '../../components/maps/RestaurantPinEditor';
import { getStoredRestaurants, updateRestaurant } from '../../services/restaurantStorage';
import { radiusFor } from '../../services/delivery';
import { isInBangladesh } from '../../services/mapLinks';
import { districtOf } from '../../data/bangladeshLocations';
import type { Restaurant } from '../../types';
import { MapPin, ChevronDown, ChevronUp, Upload } from 'lucide-react';

type PinState = 'missing' | 'auto' | 'verified';
const pinState = (r: Restaurant): PinState =>
  typeof r.lat !== 'number' || typeof r.lng !== 'number' ? 'missing' : r.pinVerified ? 'verified' : 'auto';

const BADGE: Record<PinState, { label: string; cls: string }> = {
  missing: { label: 'No pin', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  auto: { label: 'Auto pin: please check', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  verified: { label: 'Verified', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
};

export const AdminRestaurantLocationsPage: React.FC = () => {
  const [list, setList] = useState<Restaurant[]>(() => getStoredRestaurants());
  const [city, setCity] = useState('ALL');
  const [filter, setFilter] = useState<'ALL' | PinState>('ALL');
  const [openId, setOpenId] = useState<string | null>(null);
  const [bulk, setBulk] = useState('');
  const [bulkMsg, setBulkMsg] = useState('');

  useEffect(() => {
    const refresh = () => setList(getStoredRestaurants());
    window.addEventListener('foodio_restaurants_updated', refresh);
    return () => window.removeEventListener('foodio_restaurants_updated', refresh);
  }, []);

  const counts = useMemo(() => {
    const c = { missing: 0, auto: 0, verified: 0 };
    list.forEach(r => c[pinState(r)]++);
    return c;
  }, [list]);

  const rows = list
    .filter(r => city === 'ALL' || districtOf(r.area || r.location) === city)
    .filter(r => filter === 'ALL' || pinState(r) === filter)
    .sort((a, b) => ['missing', 'auto', 'verified'].indexOf(pinState(a)) - ['missing', 'auto', 'verified'].indexOf(pinState(b)));

  // Bulk: one restaurant per line -> name or id, lat, lng, radius (radius optional)
  const runBulk = () => {
    const all = getStoredRestaurants();
    let done = 0;
    const bad: string[] = [];
    bulk.split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
      const parts = line.split(/\t|,/).map(x => x.trim());
      const nums = parts.map(Number);
      const n = parts.length;
      let take = 0;
      if (n >= 4 && nums.slice(-3).every(Number.isFinite)) take = 3;
      else if (n >= 3 && nums.slice(-2).every(Number.isFinite)) take = 2;
      if (!take) return bad.push(line);
      const key = parts.slice(0, n - take).join(',').toLowerCase();
      const lat = nums[n - take], lng = nums[n - take + 1];
      const radius = take === 3 ? nums[n - 1] : undefined;
      const r = all.find(x => x.id.toLowerCase() === key || (x.slug || '').toLowerCase() === key || x.name.toLowerCase() === key);
      if (!r || !isInBangladesh({ lat, lng })) return bad.push(line);
      updateRestaurant(r.id, { lat, lng, pinVerified: true, ...(radius && radius > 0 ? { deliveryRadiusKm: radius } : {}) });
      done++;
    });
    setBulkMsg(`${done} restaurant(s) updated.${bad.length ? ` ${bad.length} line(s) skipped (name not found or location outside Bangladesh): ${bad.slice(0, 3).join(' | ')}` : ''}`);
    setList(getStoredRestaurants());
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white">Restaurant Locations</h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Every restaurant needs an exact map pin. Customers' delivery range and the 2 km rider dispatch both use it. Without a pin the
            range check is skipped and the rider call goes city-wide.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(['missing', 'auto', 'verified'] as PinState[]).map(k => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(filter === k ? 'ALL' : k)}
              className={`bg-neutral-900 border rounded-2xl p-4 text-left ${filter === k ? 'border-[#FF3B14]' : 'border-neutral-800'}`}
            >
              <p className="text-2xl font-black text-white">{counts[k]}</p>
              <p className="text-[11px] text-neutral-400">{BADGE[k].label}</p>
            </button>
          ))}
        </div>

        <div className="max-w-xs">
          <AdminCitySelect value={city} onChange={setCity} />
        </div>

        <div className="space-y-2">
          {rows.map(r => {
            const st = pinState(r);
            const open = openId === r.id;
            return (
              <div key={r.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl">
                <button type="button" onClick={() => setOpenId(open ? null : r.id)} className="w-full flex items-center justify-between gap-3 p-4 text-left">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{r.name}</p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {districtOf(r.area || r.location)} · radius {radiusFor(r)} km · {r.address}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${BADGE[st].cls}`}>{BADGE[st].label}</span>
                    {open ? <ChevronUp className="w-4 h-4 text-neutral-500" /> : <ChevronDown className="w-4 h-4 text-neutral-500" />}
                  </div>
                </button>
                {open && (
                  <div className="p-4 pt-0">
                    <div className="bg-white rounded-2xl p-4">
                      <RestaurantPinEditor restaurant={r} onSaved={() => setList(getStoredRestaurants())} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {rows.length === 0 && <p className="text-xs text-neutral-500">No restaurants match.</p>}
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#FF3B14]" /> Bulk set locations
          </h2>
          <p className="text-[11px] text-neutral-400">
            One restaurant per line: <code>name or id, lat, lng, radius</code> (radius is optional). Copy lat, lng from Google Maps (long-press the shop, tap the numbers).
          </p>
          <textarea
            value={bulk}
            onChange={e => setBulk(e.target.value)}
            rows={5}
            placeholder={'Cravino, 23.9226, 90.7151, 6\nCaffeine, 23.9231, 90.7160'}
            className="w-full px-3 py-2 text-xs bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-[#FF3B14]"
          />
          <button type="button" onClick={runBulk} className="px-4 py-2 text-xs font-bold rounded-xl bg-[#FF3B14] text-white">
            Apply
          </button>
          {bulkMsg && <p className="text-xs text-neutral-300">{bulkMsg}</p>}
        </div>
      </div>
    </AdminLayout>
  );
};
