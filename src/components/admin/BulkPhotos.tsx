import React, { useState } from 'react';
import { getStoredRestaurants, updateRestaurant } from '../../services/restaurantStorage';

const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');

/**
 * Many dish photos at once. The files stay on the server (/var/www/foodio/photos/<restaurant id>/), and each
 * dish only gets the link, matched by file name. Photos in the database would hit its 1 MB per restaurant limit.
 */
export const BulkPhotos: React.FC<{ restaurantId: string }> = ({ restaurantId }) => {
  const [msg, setMsg] = useState('');

  const connect = (files: File[]) => {
    const rest = getStoredRestaurants().find(r => r.id === restaurantId);
    if (!rest || !files.length) return;
    const byName = new Map(files.map(f => [key(f.name.replace(/\.[^.]+$/, '')), f]));
    const matched = rest.menu.filter(d => byName.has(key(d.name)));
    const unused = files.filter(f => !rest.menu.some(d => key(d.name) === key(f.name.replace(/\.[^.]+$/, ''))));
    const heavy = files.filter(f => f.size > 300 * 1024).length;
    if (!matched.length) return setMsg('No file name matches a dish name.');
    if (!window.confirm(`Set photos for ${matched.length} of ${rest.menu.length} dishes? Upload the folder to the server too.`)) return;
    updateRestaurant(restaurantId, {
      menu: rest.menu.map(d => {
        const f = byName.get(key(d.name));
        return f ? { ...d, image: `https://usefoodio.com/photos/${restaurantId}/${encodeURIComponent(f.name)}` } : d;
      }),
    });
    setMsg(
      `${matched.length} dishes connected.` +
        (unused.length ? ` No dish for: ${unused.map(f => f.name).join(', ')}.` : '') +
        (heavy ? ` ${heavy} file(s) are over 300 KB and will load slowly.` : '')
    );
  };

  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4 text-xs text-neutral-400 space-y-2">
      <p className="text-sm font-bold text-white">Add many photos at once</p>
      <p>1. Name each photo like the dish. 2. Put them in a folder called <b className="text-white">{restaurantId}</b> and upload it to the server. 3. Choose the same photos here.</p>
      <input
        type="file"
        multiple
        accept="image/*"
        onChange={e => {
          connect(Array.from(e.target.files || []));
          e.target.value = '';
        }}
      />
      {msg && <p className="text-white break-words">{msg}</p>}
    </div>
  );
};
