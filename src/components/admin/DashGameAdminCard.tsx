import React, { useEffect, useState } from 'react';
import { Gamepad2, RefreshCw } from 'lucide-react';
import {
  DEFAULT_DASH_SETTINGS,
  DashAdminStats,
  DashSettings,
  describePrize,
  getDashAdminStats,
  loadDashSettings,
  saveDashSettings,
} from '../../services/dashGame';

const inputCls =
  'w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF3B14]';

/** Admin -> Offers & Promos: controls for the weekly 10-second Dash game (stored in Firestore settings/dashGame). */
export const DashGameAdminCard: React.FC = () => {
  const [s, setS] = useState<DashSettings>({ ...DEFAULT_DASH_SETTINGS });
  const [stats, setStats] = useState<DashAdminStats | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const refreshStats = async () => {
    try {
      setStats(await getDashAdminStats());
    } catch (e) {
      console.warn('Could not load Dash stats:', e);
    }
  };

  useEffect(() => {
    loadDashSettings().then(setS);
    refreshStats();
  }, []);

  const num = (v: string) => (v === '' ? 0 : Number(v));

  const save = async () => {
    setMsg('');
    if (s.discountType !== 'Free Delivery' && s.discountAmount <= 0) {
      setMsg('Enter a discount amount above 0.');
      return;
    }
    if (s.discountType === 'Percentage' && s.discountAmount > 100) {
      setMsg('A percentage cannot be above 100.');
      return;
    }
    setSaving(true);
    try {
      await saveDashSettings(s);
      setMsg('Saved. New wins use these values straight away.');
      refreshStats();
    } catch (e: any) {
      setMsg(
        e?.code === 'permission-denied'
          ? 'Only the main admin account can change the game settings (or publish the latest firestore.rules).'
          : 'Could not save. Check your internet and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 p-4 sm:p-5 rounded-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-[#FF3B14]" />
          <h2 className="text-sm sm:text-base font-black text-white">Weekly Dash Game</h2>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              s.enabled ? 'bg-green-500/15 text-green-400 border-green-500/30' : 'bg-neutral-800 text-neutral-400 border-neutral-700'
            }`}
          >
            {s.enabled ? 'ON' : 'OFF'}
          </span>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-neutral-300 cursor-pointer">
          <input type="checkbox" checked={s.enabled} onChange={e => setS({ ...s, enabled: e.target.checked })} className="accent-[#FF3B14] w-4 h-4" />
          Game is running
        </label>
      </div>

      <p className="text-xs text-neutral-400">
        Each customer can play once a week (Monday to Sunday). Win = a personal one-use promo code with the prize below. Prize now:{' '}
        <span className="text-white font-bold">{describePrize(s)}</span>
        {s.minOrder > 0 ? `, min order ৳${s.minOrder}` : ''}.
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-neutral-400 font-semibold">Prize type</span>
          <select value={s.discountType} onChange={e => setS({ ...s, discountType: e.target.value as DashSettings['discountType'] })} className={inputCls}>
            <option value="Percentage">Percentage (%)</option>
            <option value="Fixed Amount">Fixed amount (৳)</option>
            <option value="Free Delivery">Free delivery</option>
          </select>
        </label>
        {s.discountType !== 'Free Delivery' && (
          <label className="space-y-1">
            <span className="text-neutral-400 font-semibold">{s.discountType === 'Percentage' ? 'Discount (%)' : 'Discount (৳)'}</span>
            <input type="number" min={0} value={s.discountAmount} onChange={e => setS({ ...s, discountAmount: num(e.target.value) })} className={inputCls} />
          </label>
        )}
        {s.discountType === 'Percentage' && (
          <label className="space-y-1">
            <span className="text-neutral-400 font-semibold">Max discount (৳, 0 = no cap)</span>
            <input type="number" min={0} value={s.maxDiscount} onChange={e => setS({ ...s, maxDiscount: num(e.target.value) })} className={inputCls} />
          </label>
        )}
        <label className="space-y-1">
          <span className="text-neutral-400 font-semibold">Minimum order (৳)</span>
          <input type="number" min={0} value={s.minOrder} onChange={e => setS({ ...s, minOrder: num(e.target.value) })} className={inputCls} />
        </label>
        <label className="space-y-1">
          <span className="text-neutral-400 font-semibold">Players per week</span>
          <input type="number" min={1} value={s.weeklyPlayerLimit} onChange={e => setS({ ...s, weeklyPlayerLimit: num(e.target.value) })} className={inputCls} />
        </label>
        <label className="space-y-1">
          <span className="text-neutral-400 font-semibold">Code valid for (days)</span>
          <input type="number" min={1} max={60} value={s.rewardValidDays} onChange={e => setS({ ...s, rewardValidDays: num(e.target.value) })} className={inputCls} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="px-4 py-2.5 rounded-xl bg-[#FF3B14] hover:bg-[#e03410] disabled:opacity-60 text-white text-xs font-bold transition-all cursor-pointer"
        >
          {saving ? 'Saving…' : 'Save game settings'}
        </button>
        {msg && <span className="text-xs text-neutral-300">{msg}</span>}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-neutral-800 text-xs text-neutral-400">
        <span>
          This week players: <b className="text-white">{stats ? `${stats.players} / ${s.weeklyPlayerLimit}` : '…'}</b>
        </span>
        <span>
          This week winners: <b className="text-white">{stats ? stats.winners : '…'}</b>
        </span>
        <span>
          Game codes used (all time): <b className="text-white">{stats ? stats.redeemedAllTime : '…'}</b>
        </span>
        <button type="button" onClick={refreshStats} className="flex items-center gap-1 text-neutral-300 hover:text-white cursor-pointer">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>
    </div>
  );
};
