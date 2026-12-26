import React from 'react';
import { useAdmin } from '../../context/AdminContext';
import { LAUNCH_DISTRICTS, districtOf } from '../../data/bangladeshLocations';

/** Restaurants saved under a district where Foodio does not deliver are invisible in every city list. */
export const FixDistricts: React.FC = () => {
  const { restaurants, updateRestaurant } = useAdmin();
  const wrong = restaurants.filter(r => !LAUNCH_DISTRICTS.includes(districtOf(r.area)));
  if (!wrong.length) return null;

  const home = LAUNCH_DISTRICTS[0];
  return (
    <div className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-6 space-y-2 text-xs text-white">
      <h2 className="text-sm font-bold text-amber-400">{wrong.length} restaurants have the wrong district and do not show in any city</h2>
      {wrong.map(r => (
        <div key={r.id} className="flex items-center gap-2">
          <span className="flex-1">
            <b>{r.name}</b> <span className="text-neutral-400">({r.area}) {r.address}</span>
          </span>
          <select value="" onChange={e => e.target.value && updateRestaurant(r.id, { area: e.target.value })} className="px-2 py-1.5 bg-neutral-950 border border-neutral-800 rounded-lg">
            <option value="">Set district</option>
            {LAUNCH_DISTRICTS.map(d => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
      ))}
      <button
        type="button"
        onClick={() => window.confirm(`Move all ${wrong.length} restaurants listed here to ${home}?`) && wrong.forEach(r => updateRestaurant(r.id, { area: home }))}
        className="px-4 py-2 rounded-xl bg-[#FF3B14] font-bold"
      >
        Move all to {home}
      </button>
    </div>
  );
};
