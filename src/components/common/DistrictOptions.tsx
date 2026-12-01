import React from 'react';
import { LAUNCH_DIVISIONS } from '../../data/bangladeshLocations';

/** <option>s for every launch city, grouped by division. Use inside a <select>. */
export const DistrictOptions: React.FC = () => (
  <>
    {LAUNCH_DIVISIONS.map(div => (
      <optgroup key={div.id} label={`${div.name} Division`}>
        {div.districts.map(dist => (
          <option key={dist.name} value={dist.name}>
            {dist.name}
          </option>
        ))}
      </optgroup>
    ))}
  </>
);
