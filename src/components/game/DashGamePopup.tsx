import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Copy, X, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DASH_SECONDS,
  DASH_TAPS,
  DashReward,
  DashSettings,
  DashState,
  OPEN_DASH_EVENT,
  describePrize,
  finishDashPlay,
  getDashState,
  nextGameLabel,
  startDashPlay,
} from '../../services/dashGame';

type Phase = 'closed' | 'intro' | 'playing' | 'saving' | 'won' | 'lost' | 'message';

const dismissKey = (week: number) => `foodio_dash_dismissed_${week}`;

const MESSAGES: Record<string, string> = {
  DASH_PLAYED: 'You have already played this week. The next game opens on Monday.',
  DASH_FULL: 'This week\'s game is full. Try again next Monday!',
  DASH_OFF: 'The Dash game is not running right now.',
  DASH_UNAVAILABLE: 'Could not start the game. Please check your internet and try again.',
};

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Weekly 10-second Dash popup. Shows on the home screen once per app session for a signed-in customer who can still
 * play this week. Pressing "Start" is what uses up the week's play (a loss counts too). Closing the popup before that
 * costs nothing.
 */
export const DashGamePopup: React.FC = () => {
  const { user, isLoggedIn, authReady } = useAuth() as any;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onHome = pathname === '/';

  const [phase, setPhase] = useState<Phase>('closed');
  const [state, setState] = useState<DashState | null>(null);
  const [taps, setTaps] = useState(0);
  const [left, setLeft] = useState(DASH_SECONDS * 1000);
  const [reward, setReward] = useState<DashReward | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const weekRef = useRef(0);
  const tapsRef = useRef(0);
  const doneRef = useRef(true);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const stopTimer = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
  };
  useEffect(() => stopTimer, []);

  const uid: string | undefined = user?.id;

  // Decide whether to show the intro (home screen, signed in, can still play this week, not dismissed this session).
  const check = useCallback(
    async (force: boolean) => {
      if (!uid) return;
      const s = await getDashState(uid);
      if (s.kind !== 'available') {
        if (force) {
          setState(s);
          setMessage(
            s.kind === 'played'
              ? `You have already played this week. Next game: ${nextGameLabel(s.weekIndex)}.`
              : s.kind === 'full'
                ? `This week's game is full. Next game: ${nextGameLabel(s.weekIndex)}.`
                : MESSAGES.DASH_OFF
          );
          setPhase('message');
        }
        return;
      }
      if (!force) {
        try {
          if (sessionStorage.getItem(dismissKey(s.weekIndex))) return;
        } catch {
          /* storage unavailable */
        }
      }
      setState(s);
      weekRef.current = s.weekIndex;
      setPhase('intro');
    },
    [uid]
  );

  useEffect(() => {
    if (!authReady || !isLoggedIn || !uid || !onHome) return;
    const t = window.setTimeout(() => check(false), 1500);
    return () => window.clearTimeout(t);
  }, [authReady, isLoggedIn, uid, onHome, check]);

  // The Offers screens have a "Play this week's game" button that fires this event.
  useEffect(() => {
    const open = () => {
      if (phase === 'closed' || phase === 'message') check(true);
    };
    window.addEventListener(OPEN_DASH_EVENT, open);
    return () => window.removeEventListener(OPEN_DASH_EVENT, open);
  }, [check, phase]);

  const close = () => {
    stopTimer();
    if (phase === 'intro' && state && state.kind === 'available') {
      try {
        sessionStorage.setItem(dismissKey(state.weekIndex), '1');
      } catch {
        /* ignore */
      }
    }
    setPhase('closed');
  };

  const start = async () => {
    if (!uid || busy) return;
    setBusy(true);
    try {
      const { weekIndex } = await startDashPlay(uid);
      weekRef.current = weekIndex;
      tapsRef.current = 0;
      doneRef.current = false;
      setTaps(0);
      setLeft(DASH_SECONDS * 1000);
      setPhase('playing');
      startedAtRef.current = performance.now();
      stopTimer();
      timerRef.current = window.setInterval(() => {
        const remaining = Math.max(0, DASH_SECONDS * 1000 - (performance.now() - startedAtRef.current));
        setLeft(remaining);
        if (remaining <= 0 && !doneRef.current) {
          doneRef.current = true;
          stopTimer();
          void finishLost();
        }
      }, 100);
    } catch (e: any) {
      setMessage(MESSAGES[e?.message] || MESSAGES.DASH_UNAVAILABLE);
      setPhase('message');
    } finally {
      setBusy(false);
    }
  };

  // The interval cannot call `finish` directly (stale closure), so the loss path has its own small helper.
  const finishLost = async () => {
    if (!uid) return;
    setPhase('saving');
    try {
      await finishDashPlay(uid, weekRef.current, false);
    } finally {
      setPhase('lost');
    }
  };

  const tap = () => {
    if (phase !== 'playing' || doneRef.current) return;
    tapsRef.current += 1;
    setTaps(tapsRef.current);
    if (tapsRef.current >= DASH_TAPS) {
      doneRef.current = true;
      stopTimer();
      void (async () => {
        setPhase('saving');
        try {
          const r = await finishDashPlay(uid as string, weekRef.current, true);
          if (r) {
            setReward(r);
            setPhase('won');
          }
        } catch (e) {
          console.warn('Dash reward could not be saved:', e);
          setMessage('You won, but the reward could not be saved. Check your internet and tap Retry.');
          setPhase('message');
        }
      })();
    }
  };

  const retrySave = async () => {
    if (!uid) return;
    setPhase('saving');
    try {
      const r = await finishDashPlay(uid, weekRef.current, true);
      if (r) {
        setReward(r);
        setPhase('won');
      }
    } catch {
      setMessage('Still could not save the reward. Please try again in a moment.');
      setPhase('message');
    }
  };

  const copyCode = () => {
    if (!reward) return;
    try {
      navigator.clipboard.writeText(reward.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* ignore */
    }
  };

  if (phase === 'closed' || !uid) return null;

  const settings: DashSettings | null = state && state.kind !== 'off' ? state.settings : null;
  const progress = Math.min(1, taps / DASH_TAPS);
  const canRetry = phase === 'message' && message.startsWith('You won');
  const showClose = phase === 'intro' || phase === 'won' || phase === 'lost' || phase === 'message';

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl">
        {showClose && (
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {phase === 'intro' && settings && (
          <>
            <h2 className="text-2xl font-black text-neutral-900">{DASH_SECONDS}-second dash! 🛵</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Get the rider home. Tap {DASH_TAPS} times before the timer hits zero and win{' '}
              <span className="font-extrabold text-[#FF3B14]">{describePrize(settings)}</span>
              {settings.minOrder > 0 ? ` on orders of ৳${settings.minOrder}+` : ''}.
            </p>
            <div className="mt-5 flex h-16 items-center justify-between rounded-full bg-neutral-100 px-5 text-3xl">
              <span>🛵</span>
              <span>🏠</span>
            </div>
            <button
              type="button"
              onClick={start}
              disabled={busy}
              className="mt-5 w-full rounded-2xl bg-[#FF3B14] py-4 text-base font-extrabold text-white shadow-lg shadow-[#FF3B14]/25 active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? 'Starting…' : 'Start'}
            </button>
            <p className="mt-3 text-[11px] leading-relaxed text-neutral-400">
              One play per week for each customer. A loss uses up this week's play. Only the first{' '}
              {settings.weeklyPlayerLimit} players each week can join.
            </p>
          </>
        )}

        {phase === 'playing' && (
          <>
            <h2 className="text-2xl font-black text-neutral-900">Tap tap tap! ⚡</h2>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FF3B14] px-4 py-1.5 text-sm font-extrabold text-white">
              ⏱ {(left / 1000).toFixed(1)}s
            </div>
            <div className="relative mt-5 h-16 rounded-full bg-neutral-100">
              <span
                className="absolute top-1/2 -translate-y-1/2 text-3xl transition-[left] duration-150 ease-out"
                style={{ left: `calc(12px + (100% - 24px - 2rem) * ${progress})` }}
              >
                🛵
              </span>
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-3xl">🏠</span>
            </div>
            <p className="mt-3 inline-block rounded-full bg-neutral-100 px-4 py-1 text-sm font-extrabold text-neutral-700">
              {taps} / {DASH_TAPS}
            </p>
            <button
              type="button"
              onPointerDown={e => {
                e.preventDefault();
                tap();
              }}
              className="mt-4 flex w-full touch-manipulation select-none items-center justify-center gap-2 rounded-2xl bg-[#FF3B14] py-5 text-lg font-extrabold text-white shadow-lg shadow-[#FF3B14]/25 active:scale-[0.97]"
            >
              TAP <Zap className="h-5 w-5 fill-current" />
            </button>
          </>
        )}

        {phase === 'saving' && (
          <div className="py-10">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-neutral-200 border-t-[#FF3B14]" />
            <p className="mt-4 text-sm font-semibold text-neutral-600">Saving your result…</p>
          </div>
        )}

        {phase === 'won' && reward && (
          <>
            <div className="text-5xl">🏁</div>
            <h2 className="mt-2 text-2xl font-black text-neutral-900">Smooth ride! You won!</h2>
            <p className="mt-2 text-sm text-neutral-600">
              {describePrize(reward)}
              {reward.minOrder > 0 ? ` on orders of ৳${reward.minOrder}+` : ''}. Enter the code at checkout.
            </p>
            <button
              type="button"
              onClick={copyCode}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#FF3B14]/50 bg-orange-50 py-3.5"
            >
              <span className="text-xl font-black tracking-wider text-[#FF3B14]">{reward.code}</span>
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-[#FF3B14]" />}
            </button>
            <p className="mt-2 text-[11px] text-neutral-400">
              Valid till {fmtDate(reward.expiresAt)} · one use · only for your account. You can find it again in Offers.
            </p>
            <button
              type="button"
              onClick={() => {
                close();
                navigate('/restaurants');
              }}
              className="mt-4 w-full rounded-2xl bg-[#FF3B14] py-4 text-base font-extrabold text-white shadow-lg shadow-[#FF3B14]/25 active:scale-[0.98]"
            >
              Shop now
            </button>
          </>
        )}

        {phase === 'lost' && (
          <>
            <div className="text-5xl">⏱️</div>
            <h2 className="mt-2 text-2xl font-black text-neutral-900">So close!</h2>
            <p className="mt-2 text-sm text-neutral-600">
              The rider ran out of time. You can try again next week
              {state && state.kind !== 'off' ? ` (${nextGameLabel(state.weekIndex)})` : ''}.
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-5 w-full rounded-2xl bg-neutral-900 py-4 text-base font-extrabold text-white active:scale-[0.98]"
            >
              OK
            </button>
          </>
        )}

        {phase === 'message' && (
          <>
            <div className="text-5xl">🛵</div>
            <p className="mt-3 text-sm font-semibold text-neutral-700">{message}</p>
            <button
              type="button"
              onClick={canRetry ? retrySave : close}
              className="mt-5 w-full rounded-2xl bg-[#FF3B14] py-4 text-base font-extrabold text-white active:scale-[0.98]"
            >
              {canRetry ? 'Retry' : 'OK'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
