import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  DASH_SECONDS,
  DASH_TAPS,
  DashReward,
  DashState,
  OPEN_DASH_EVENT,
  describePrize,
  finishDashPlay,
  getDashStateCached,
  nextGameLabel,
  startDashPlay,
} from '../../services/dashGame';
import { DashGameView, DashPhase } from './DashGameView';

const dismissKey = (week: number) => `foodio_dash_dismissed_${week}`;
/** The popup opens by itself only ONCE per app session (e.g. not again each time the customer comes back to Home). */
let autoShownFor = '';

const MESSAGES: Record<string, string> = {
  DASH_PLAYED: 'You have already played this week. The next game opens on Monday.',
  DASH_FULL: "This week's game is full. Try again next Monday!",
  DASH_OFF: 'The Dash game is not running right now.',
  DASH_UNAVAILABLE: 'Could not start the game. Please check your internet and try again.',
};

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const buzz = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
};

/**
 * Weekly 10-second Dash popup. For a signed-in customer the state is prefetched right after login, so on Home the popup
 * opens about half a second after the screen is visible. Pressing "Let's go" is what uses up the week's play (a loss
 * counts too). Closing the popup before that costs nothing.
 */
export const DashGamePopup: React.FC = () => {
  const { user, isLoggedIn, authReady } = useAuth() as any;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const uid: string | undefined = user?.id;

  const [phase, setPhase] = useState<DashPhase | 'closed'>('closed');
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

  // 1) Prefetch as soon as the customer is signed in (does not need the Home screen yet).
  useEffect(() => {
    if (authReady && isLoggedIn && uid) void getDashStateCached(uid);
  }, [authReady, isLoggedIn, uid]);

  // 2) On Home: open the intro shortly after, once per session.
  const openIntro = useCallback(
    async (force: boolean) => {
      if (!uid) return;
      const s = await getDashStateCached(uid, force);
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
        const key = `${uid}_${s.weekIndex}`;
        if (autoShownFor === key) return;
        try {
          if (sessionStorage.getItem(dismissKey(s.weekIndex))) return;
        } catch {
          /* storage unavailable */
        }
        autoShownFor = key;
      }
      setState(s);
      weekRef.current = s.weekIndex;
      setPhase('intro');
    },
    [uid]
  );

  useEffect(() => {
    if (!authReady || !isLoggedIn || !uid || !onHome) return;
    const t = window.setTimeout(() => void openIntro(false), 500);
    return () => window.clearTimeout(t);
  }, [authReady, isLoggedIn, uid, onHome, openIntro]);

  // The Offers screens have a "Play this week's game" button that fires this event.
  useEffect(() => {
    const open = () => {
      if (phase === 'closed' || phase === 'message') void openIntro(true);
    };
    window.addEventListener(OPEN_DASH_EVENT, open);
    return () => window.removeEventListener(OPEN_DASH_EVENT, open);
  }, [openIntro, phase]);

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

  const saveResult = async (won: boolean) => {
    if (!uid) return;
    setPhase('saving');
    try {
      const r = await finishDashPlay(uid, weekRef.current, won);
      if (won && r) {
        setReward(r);
        buzz([40, 50, 90]);
        setPhase('won');
      } else {
        setPhase('lost');
      }
    } catch (e) {
      console.warn('Dash result could not be saved:', e);
      if (won) {
        setMessage('You won, but the reward could not be saved. Check your internet and tap Retry.');
        setPhase('message');
      } else {
        setPhase('lost');
      }
    }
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
          void saveResult(false);
        }
      }, 80);
    } catch (e: any) {
      setMessage((MESSAGES[e?.message] || MESSAGES.DASH_UNAVAILABLE) + (e?.message === 'DASH_UNAVAILABLE' && e?.code ? ` (${e.code})` : ''));
      setPhase('message');
    } finally {
      setBusy(false);
    }
  };

  const tap = () => {
    if (phase !== 'playing' || doneRef.current) return;
    tapsRef.current += 1;
    setTaps(tapsRef.current);
    buzz(14);
    if (tapsRef.current >= DASH_TAPS) {
      doneRef.current = true;
      stopTimer();
      void saveResult(true);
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

  const settings = state && state.kind !== 'off' ? state.settings : null;

  return (
    <DashGameView
      phase={phase}
      prize={settings ? describePrize(settings) : ''}
      minOrder={settings ? settings.minOrder : 0}
      weeklyLimit={settings ? settings.weeklyPlayerLimit : 100}
      taps={taps}
      tapsNeeded={DASH_TAPS}
      leftMs={left}
      totalMs={DASH_SECONDS * 1000}
      reward={
        reward
          ? { code: reward.code, prize: describePrize(reward), minOrder: reward.minOrder, validTill: fmtDate(reward.expiresAt) }
          : null
      }
      message={message}
      nextGame={state && state.kind !== 'off' ? nextGameLabel(state.weekIndex) : ''}
      busy={busy}
      copied={copied}
      canRetry={phase === 'message' && message.startsWith('You won')}
      onStart={start}
      onTap={tap}
      onClose={close}
      onCopy={copyCode}
      onShop={() => {
        close();
        navigate('/restaurants');
      }}
      onRetry={async () => {
        await saveResult(true);
      }}
    />
  );
};
