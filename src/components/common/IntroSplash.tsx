import React, { useEffect, useRef, useState } from 'react';
import { APP_MODE, IS_APP } from '../../appMode';
import { isAppReady } from '../../appReady';

/**
 * Opening animation: a Foodio delivery rider rides a scooter from the left edge to the right.
 * The white cover is wiped away right behind the scooter, so the app appears as the rider passes.
 *
 * - Website: shown once per browser session, never in staff areas.
 * - Android apps (customer / restaurant / rider): shown on every launch. The scooter keeps
 *   riding (cover stays closed) until the app has really finished loading, and only then does
 *   the final pass uncover the app, so it never opens half-loaded.
 */
const SEEN_KEY = 'foodio_intro_seen';
// Final ride that uncovers the app. Was 850 ms; +2 seconds so the scooter animation is longer.
const REVEAL_MS = 850 + 2000;
const LOOP_MS = 500;
const START_DELAY_MS = 40;
const MAX_WAIT_MS = 3000;

const APP_LABEL: Record<string, string> = {
  customer: '',
  restaurant: 'Restaurant Partner',
  rider: 'Rider',
  web: '',
};

function shouldPlay(): boolean {
  if (typeof window === 'undefined') return false;
  if (IS_APP) return true; // every launch of the Android apps
  const p = window.location.pathname;
  if (p.startsWith('/admin') || p.startsWith('/partner') || p.startsWith('/rider')) return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (sessionStorage.getItem(SEEN_KEY)) return false;
  } catch {
    /* storage blocked: just play it */
  }
  return true;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export const IntroSplash: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => shouldPlay());
  const coverRef = useRef<HTMLDivElement>(null);
  const riderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
    // the plain HTML splash in index.html (shown while the JS loads) can go now
    document.getElementById('boot-splash')?.remove();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const cover = coverRef.current!;
    const rider = riderRef.current!;
    const vw = () => window.innerWidth;
    const W = () => rider.getBoundingClientRect().width || 300;

    let raf = 0;
    let passStart = 0;
    let phase: 'loop' | 'reveal' = 'loop';
    const launchedAt = performance.now();

    const place = (p: number, wipe: boolean) => {
      const w = W();
      const x = -w + p * (vw() + w + 20);
      rider.style.transform = `translate3d(${x}px,0,0)`;
      // front wheel is ~88% along the scooter; uncover the page up to there (final pass only)
      cover.style.clipPath = wipe ? `inset(0 0 0 ${Math.max(0, x + w * 0.88)}px)` : 'none';
    };
    place(0, false);

    const startPass = (now: number, first: boolean) => {
      passStart = now + (first ? START_DELAY_MS : 0);
      const waited = now - launchedAt;
      // Only uncover the app when it is really loaded (or after a safety timeout)
      phase = !first && (isAppReady() || waited > MAX_WAIT_MS) ? 'reveal' : 'loop';
      if (first && (isAppReady() || !IS_APP)) phase = 'reveal';
    };

    const tick = (now: number) => {
      if (!passStart) startPass(now, true);
      const dur = phase === 'reveal' ? REVEAL_MS : LOOP_MS;
      const p = Math.min(1, Math.max(0, (now - passStart) / dur));
      place(ease(p), phase === 'reveal');
      if (p >= 1) {
        if (phase === 'reveal') {
          setVisible(false);
          return;
        }
        startPass(now, false);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 z-[9999] overflow-hidden" style={{ pointerEvents: 'none' }}>
      <style>{`
        @keyframes fdSpin { to { transform: rotate(360deg); } }
        @keyframes fdBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes fdRoad { to { background-position: -64px 0; } }
        @keyframes fdPuff { 0% { opacity:.55; transform: translate(0,0) scale(.5); } 100% { opacity:0; transform: translate(-46px,-14px) scale(1.5); } }
        @keyframes fdLine { 0% { opacity:0; transform: translateX(10px); } 40% { opacity:.8; } 100% { opacity:0; transform: translateX(-30px); } }
        .fd-wheel { transform-box: view-box; animation: fdSpin .35s linear infinite; }
        .fd-body { animation: fdBob .3s ease-in-out infinite; }
        .fd-puff { transform-box: fill-box; transform-origin: center; animation: fdPuff .7s ease-out infinite; }
        .fd-line { animation: fdLine .5s linear infinite; }
      `}</style>

      {/* cover (wiped away behind the scooter) with soft warm background + road */}
      <div
        ref={coverRef}
        className="absolute inset-0 bg-white"
        style={{ pointerEvents: 'all', background: 'radial-gradient(ellipse at 50% 60%, #fff4ec 0%, #ffffff 65%)' }}
      >
      {/* brand mark */}
      {IS_APP && (
        <div className="absolute left-0 right-0 flex flex-col items-center" style={{ top: 'calc(50% - clamp(230px, 36vw, 380px) * 0.38 - 110px)' }}>
          <img src="/brand/app-icon.png" alt="" className="w-20 h-auto" />
          {APP_LABEL[APP_MODE] && (
            <span className="mt-2 px-3 py-1 rounded-full bg-[#FF3B14] text-white text-xs font-extrabold tracking-wide">
              {APP_LABEL[APP_MODE]}
            </span>
          )}
        </div>
      )}
      {/* road */}
      <div className="absolute left-0 right-0" style={{ top: 'calc(50% + clamp(230px, 36vw, 380px) * 0.237)' }}>
        <div
          className="h-[3px] w-full opacity-30"
          style={{
            backgroundImage: 'repeating-linear-gradient(90deg,#FF3B14 0 32px,transparent 32px 64px)',
            animation: 'fdRoad .25s linear infinite',
          }}
        />
      </div>
      </div>

      {/* rider (outside the clipped cover so it stays visible) */}
      <div
        ref={riderRef}
        className="absolute left-0 will-change-transform"
        style={{ top: '50%', width: 'clamp(230px, 36vw, 380px)', marginTop: 'calc(clamp(230px, 36vw, 380px) * -0.38)' }}
      >
        <svg viewBox="0 0 300 200" className="w-full h-auto block overflow-visible" role="presentation">
          <defs>
            <linearGradient id="fdBox" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FF7A00" />
              <stop offset="1" stopColor="#FF3B14" />
            </linearGradient>
          </defs>

          {/* ground shadow */}
          <ellipse cx="150" cy="186" rx="115" ry="6" fill="#000" opacity="0.12" />

          {/* speed lines behind */}
          <g stroke="#FF3B14" strokeWidth="3" strokeLinecap="round">
            <line className="fd-line" x1="-10" y1="70" x2="-40" y2="70" style={{ animationDelay: '0s' }} />
            <line className="fd-line" x1="-6" y1="100" x2="-50" y2="100" style={{ animationDelay: '.15s' }} />
            <line className="fd-line" x1="-12" y1="130" x2="-38" y2="130" style={{ animationDelay: '.3s' }} />
          </g>
          {/* exhaust puffs */}
          <circle className="fd-puff" cx="30" cy="158" r="7" fill="#9ca3af" />
          <circle className="fd-puff" cx="30" cy="158" r="7" fill="#9ca3af" style={{ animationDelay: '.35s' }} />

          {/* wheels */}
          {[62, 240].map(cx => (
            <g key={cx}>
              <circle cx={cx} cy="160" r="25" fill="#111418" />
              <circle cx={cx} cy="160" r="13" fill="#e5e7eb" />
              <g className="fd-wheel" style={{ transformOrigin: `${cx}px 160px` }}>
                <line x1={cx - 13} y1="160" x2={cx + 13} y2="160" stroke="#6b7280" strokeWidth="2.5" />
                <line x1={cx} y1="147" x2={cx} y2="173" stroke="#6b7280" strokeWidth="2.5" />
                <circle cx={cx} cy="147" r="2.6" fill="#FF3B14" />
              </g>
              <circle cx={cx} cy="160" r="3.5" fill="#111418" />
            </g>
          ))}

          <g className="fd-body">
            {/* scooter body */}
            <path d="M40 150 C38 122 66 112 100 112 L152 112 C162 112 167 120 172 132 L178 148 Z" fill="#1f2937" />
            <path d="M44 140 L170 140" stroke="#FF3B14" strokeWidth="5" strokeLinecap="round" />
            <rect x="150" y="142" width="72" height="10" rx="5" fill="#374151" />
            <path d="M214 148 L205 96 Q205 90 213 90 L226 90 L246 148 Z" fill="#1f2937" />
            <line x1="231" y1="96" x2="241" y2="158" stroke="#9ca3af" strokeWidth="4" strokeLinecap="round" />
            <line x1="222" y1="92" x2="217" y2="68" stroke="#374151" strokeWidth="5" strokeLinecap="round" />
            <line x1="208" y1="68" x2="226" y2="68" stroke="#111418" strokeWidth="7" strokeLinecap="round" />
            <circle cx="244" cy="104" r="6" fill="#fde047" />
            <circle cx="244" cy="104" r="11" fill="#fde047" opacity="0.25" />
            <rect x="76" y="100" width="76" height="14" rx="7" fill="#111418" />

            {/* top box rack */}
            <rect x="14" y="108" width="92" height="5" rx="2.5" fill="#374151" />
            {/* TOP BOX */}
            <rect x="6" y="46" width="84" height="64" rx="9" fill="url(#fdBox)" />
            <rect x="6" y="46" width="84" height="14" rx="7" fill="#000" opacity="0.14" />
            <line x1="6" y1="62" x2="90" y2="62" stroke="#fff" strokeWidth="1.5" opacity="0.6" />
            <rect x="42" y="52" width="12" height="4" rx="2" fill="#fff" opacity="0.8" />
            <text
              x="48"
              y="92"
              textAnchor="middle"
              fontFamily="Inter, 'Helvetica Neue', Arial, sans-serif"
              fontWeight="900"
              fontSize="21"
              fill="#fff"
              letterSpacing="-0.5"
            >
              foodio
            </text>

            {/* rider: leg */}
            <path d="M112 98 L150 108 L164 142" stroke="#1e3a8a" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="156" y="138" width="22" height="9" rx="4" fill="#111418" />
            {/* torso */}
            <path d="M112 98 L130 54" stroke="#111418" strokeWidth="24" strokeLinecap="round" />
            <path d="M118 84 L124 68" stroke="#FF7A00" strokeWidth="6" strokeLinecap="round" />
            {/* arm */}
            <path d="M134 60 L170 74 L212 68" stroke="#111418" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="214" cy="68" r="6" fill="#f2b896" />
            {/* head + helmet */}
            <circle cx="140" cy="36" r="13" fill="#f2b896" />
            <path d="M121 36 A19 19 0 0 1 159 36 L159 40 L121 40 Z" fill="#FF3B14" />
            <rect x="146" y="35" width="16" height="9" rx="4" fill="#111418" opacity="0.85" />
            <path d="M124 28 Q132 20 144 20" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
          </g>
        </svg>
      </div>
    </div>
  );
};
