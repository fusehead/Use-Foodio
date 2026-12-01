import React from 'react';
import { LAUNCH_CITIES } from '../../data/bangladeshLocations';
import type { AdminOrder } from '../../types/admin';
import { districtOf } from '../../data/bangladeshLocations';

/** City of an order: the cityId saved with the order, else worked out from the delivery area (older orders). */
export const orderCity = (o: Pick<AdminOrder, 'cityId' | 'customer'>): string =>
  o.cityId || districtOf(o.customer?.area || '');

interface Props {
  value: string;
  onChange: (city: string) => void;
  className?: string;
}

/** "All cities" + the launch cities. value 'ALL' means no filter. */
export const AdminCitySelect: React.FC<Props> = ({ value, onChange, className }) => (
  <select
    value={value}
    onChange={e => onChange(e.target.value)}
    aria-label="Filter by city"
    className={
      className ||
      'w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-[#FF3B14]'
    }
  >
    <option value="ALL">All Cities</option>
    {LAUNCH_CITIES.filter(c => c.isActive).map(c => (
      <option key={c.district} value={c.district}>
        {c.district}
      </option>
    ))}
  </select>
);
