import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { updateRestaurant } from '../../services/restaurantStorage';
import { from24h, summarizeHours } from '../../services/openingHours';
import type { WeeklyOpeningHours } from '../../types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const box = 'px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-xs';
const btn = 'px-4 py-2 rounded-xl text-white text-xs font-bold';

/** Admin -> Restaurants: open, close (for a while) or set daily hours, for one restaurant or all. */
export const OpenCloseControl: React.FC = () => {
  const { restaurants } = useAdmin();
  const [target, setTarget] = useState('all');
  const [minutes, setMinutes] = useState(0);
  const [from, setFrom] = useState('10:00');
  const [to, setTo] = useState('22:00');
  const [msg, setMsg] = useState('');

  const apply = (question: string, patch: () => Parameters<typeof updateRestaurant>[1]) => {
    const ids = target === 'all' ? restaurants.map(r => r.id) : [target];
    const who = target === 'all' ? `ALL ${ids.length} restaurants` : restaurants.find(r => r.id === target)?.name;
    if (!window.confirm(`${question} for ${who}?`)) return;
    const done = ids.filter(id => updateRestaurant(id, patch())).length;
    setMsg(`Updated ${done} restaurant(s).`);
  };

  const open = () => apply('Open now', () => ({ isOpen: true, status: 'open', pausedUntil: 0 }));
  const close = () =>
    apply(minutes ? `Close for ${minutes} minutes` : 'Close', () => ({
      isOpen: false,
      status: 'closed',
      pausedUntil: minutes ? Date.now() + minutes * 60000 : 0, // it opens again by itself after this
    }));
  const hours = () => {
    if (!from || !to || from === to) return setMsg('Choose different opening and closing times.');
    const weekly: WeeklyOpeningHours[] = DAYS.map(day => ({ day, isOpen: true, slots: [{ open: from24h(from), close: from24h(to) }] }));
    apply(`Set daily hours ${from24h(from)} - ${from24h(to)}`, () => ({ weeklyHours: weekly, openingHours: summarizeHours(weekly) }));
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-3 text-xs text-neutral-400">
      <h2 className="text-sm font-bold text-white">Open / Close</h2>
      <select className={`${box} w-full sm:w-80`} value={target} onChange={e => setTarget(e.target.value)}>
        <option value="all">All restaurants</option>
        {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`${btn} bg-emerald-600`} onClick={open}>Open now</button>
        <button type="button" className={`${btn} bg-rose-600`} onClick={close}>Close</button>
        <select className={box} value={minutes} onChange={e => setMinutes(Number(e.target.value))}>
          <option value={0}>until I open it</option>
          <option value={30}>for 30 minutes</option>
          <option value={60}>for 1 hour</option>
          <option value={120}>for 2 hours</option>
          <option value={240}>for 4 hours</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span>Daily hours</span>
        <input type="time" className={box} value={from} onChange={e => setFrom(e.target.value)} />
        <span>to</span>
        <input type="time" className={box} value={to} onChange={e => setTo(e.target.value)} />
        <button type="button" className={`${btn} bg-neutral-800`} onClick={hours}>Set hours</button>
      </div>
      {msg && <p className="text-white">{msg}</p>}
    </div>
  );
};
