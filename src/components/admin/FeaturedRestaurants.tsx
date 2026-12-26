import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { saveFeatured, useFeatured } from '../../services/featured';

/** Admin -> Restaurants: choose which restaurants customers see first, and in what order. */
export const FeaturedRestaurants: React.FC = () => {
  const { restaurants } = useAdmin();
  const saved = useFeatured();
  const [msg, setMsg] = useState('');
  // ids of deleted restaurants are dropped at the next change
  const ids = (saved || []).filter(id => restaurants.some(r => r.id === id));
  const nameOf = (id: string) => restaurants.find(r => r.id === id)?.name || id;

  const save = (next: string[]) => {
    setMsg('');
    saveFeatured(next).catch(() => setMsg('Could not save. Only the main admin can change this.'));
  };
  const move = (i: number, by: number) => {
    const next = [...ids];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    save(next);
  };
  const btn = 'px-2.5 py-1 rounded-lg bg-neutral-800 text-white text-xs font-bold disabled:opacity-30';

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-3">
      <h2 className="text-sm font-bold text-white">Top Restaurants (shown first to customers)</h2>
      {ids.map((id, i) => (
        <div key={id} className="flex items-center gap-2 text-xs text-white">
          <span className="w-6 text-neutral-500">{i + 1}.</span>
          <span className="flex-1 font-bold">{nameOf(id)}</span>
          <button type="button" aria-label="Move up" className={btn} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
          <button type="button" aria-label="Move down" className={btn} disabled={i === ids.length - 1} onClick={() => move(i, 1)}>↓</button>
          <button type="button" className={btn} onClick={() => save(ids.filter(x => x !== id))}>Remove</button>
        </div>
      ))}
      <select
        value=""
        disabled={saved === null}
        onChange={e => e.target.value && save([...ids, e.target.value])}
        className="w-full sm:w-80 px-3 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs"
      >
        <option value="">+ Add a restaurant to the top</option>
        {restaurants.filter(r => !ids.includes(r.id)).map(r => (
          <option key={r.id} value={r.id}>{r.name}</option>
        ))}
      </select>
      {msg && <p className="text-xs text-red-400">{msg}</p>}
    </div>
  );
};
