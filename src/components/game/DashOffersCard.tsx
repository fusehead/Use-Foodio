import React, { useEffect, useState } from 'react';
import { Check, Copy, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DashReward,
  DashState,
  OPEN_DASH_EVENT,
  describePrize,
  getDashStateCached,
  getMyDashRewards,
  nextGameLabel,
  rewardToPromo,
} from '../../services/dashGame';
import { getUsedPromoCodes, promoIsLive } from '../../services/promos';

/**
 * Offers screens: the customer's weekly Dash reward code(s) (only unused, not expired ones) and a button to play this
 * week's game. Renders nothing when the game is off and the customer has no reward.
 */
export const DashOffersCard: React.FC = () => {
  const { user } = useAuth() as any;
  const uid: string | undefined = user?.id;
  const [state, setState] = useState<DashState | null>(null);
  const [rewards, setRewards] = useState<DashReward[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      setState(null);
      setRewards([]);
      return;
    }
    let alive = true;
    (async () => {
      const [s, mine] = await Promise.all([getDashStateCached(uid), getMyDashRewards(uid)]);
      const live = mine.filter(r => promoIsLive(rewardToPromo(r)));
      const used = live.length ? await getUsedPromoCodes(uid, live.map(r => r.code)) : [];
      if (!alive) return;
      setState(s);
      setRewards(live.filter(r => !used.includes(r.code)));
    })();
    return () => {
      alive = false;
    };
  }, [uid]);

  const copy = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(null), 2200);
    } catch {
      /* ignore */
    }
  };

  if (!uid || (!rewards.length && (!state || state.kind === 'off'))) return null;

  return (
    <div className="space-y-3">
      {rewards.map(r => (
        <div key={r.code} className="rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF3B14]">Your weekly Dash reward 🛵</p>
          <p className="mt-1 text-base font-extrabold text-neutral-900">
            {describePrize(r)}
            {r.minOrder > 0 ? ` on orders of ৳${r.minOrder}+` : ''}
          </p>
          <button
            type="button"
            onClick={() => copy(r.code)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#FF3B14]/50 bg-white py-3"
          >
            <span className="text-lg font-black tracking-wider text-[#FF3B14]">{r.code}</span>
            {copied === r.code ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-[#FF3B14]" />}
          </button>
          <p className="mt-2 text-[11px] text-neutral-500">
            Valid till {new Date(r.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · one use · only for your account
          </p>
        </div>
      ))}

      {state && state.kind === 'available' && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_DASH_EVENT))}
          className="flex w-full items-center justify-between rounded-3xl bg-gradient-to-r from-[#FF7A00] to-[#FF3B14] p-4 text-left text-white shadow-md shadow-orange-500/25 active:scale-[0.99]"
        >
          <span>
            <span className="block text-base font-extrabold">Play this week's 10-second Dash</span>
            <span className="block text-xs text-white/85">Win {describePrize(state.settings)} · {state.spotsLeft} spots left</span>
          </span>
          <Zap className="h-6 w-6 shrink-0 fill-current" />
        </button>
      )}
      {state && (state.kind === 'played' || state.kind === 'full') && (
        <p className="rounded-2xl bg-neutral-100 px-4 py-3 text-xs font-semibold text-neutral-600">
          {state.kind === 'played' ? 'You have played this week.' : "This week's Dash game is full."} Next game: {nextGameLabel(state.weekIndex)}.
        </p>
      )}
    </div>
  );
};
