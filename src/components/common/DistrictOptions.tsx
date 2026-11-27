import React from 'react';
import { BD_DIVISIONS } from '../../data/bangladeshLocations';

/** <option>s for every district in Bangladesh, grouped by division. Use inside a <select>. */
export const DistrictOptions: React.FC = () => (
  <>
    {BD_DIVISIONS.map(div => (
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
