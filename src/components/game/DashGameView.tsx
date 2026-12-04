import React from 'react';

/** Presentation only (no Firebase here): the popup's look for every phase. Styling is self-contained (dg-* classes). */
export type DashPhase = 'intro' | 'playing' | 'saving' | 'won' | 'lost' | 'message';

export interface DashViewReward {
  code: string;
  prize: string; // "10% OFF (up to ৳50)"
  minOrder: number;
  validTill: string; // "9 Dec 2026"
}

export interface DashViewProps {
  phase: DashPhase;
  prize: string;
  minOrder: number;
  weeklyLimit: number;
  taps: number;
  tapsNeeded: number;
  leftMs: number;
  totalMs: number;
  reward: DashViewReward | null;
  message: string;
  nextGame: string;
  busy: boolean;
  copied: boolean;
  canRetry: boolean;
  onStart: () => void;
  onTap: () => void;
  onClose: () => void;
  onCopy: () => void;
  onShop: () => void;
  onRetry: () => void;
}

const CSS = `
.dg-overlay{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:16px;
  padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom));
  background:rgba(12,10,16,.64);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:dg-fade .22s ease-out both}
.dg-card{position:relative;width:100%;max-width:360px;border-radius:30px;background:#fff;overflow:hidden;
  box-shadow:0 30px 80px rgba(0,0,0,.45);animation:dg-pop .38s cubic-bezier(.2,1.3,.4,1) both;font-family:inherit;color:#1c1b22}
.dg-hero{position:relative;padding:26px 20px 46px;text-align:center;color:#fff;overflow:hidden;
  background:linear-gradient(135deg,#FF8A00 0%,#FF3B14 62%,#E8260A 100%)}
.dg-hero--lost{background:linear-gradient(135deg,#6b7385 0%,#3d4455 100%)}
.dg-hero--compact{padding:18px 20px 40px}
.dg-hero:before,.dg-hero:after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.13)}
.dg-hero:before{width:150px;height:150px;left:-46px;top:-58px}
.dg-hero:after{width:110px;height:110px;right:-34px;bottom:-26px}
.dg-curve{position:absolute;left:0;right:0;bottom:-1px;height:26px;background:#fff;border-radius:60% 60% 0 0/100% 100% 0 0;z-index:1}
.dg-emoji{position:relative;z-index:2;font-size:54px;line-height:1;display:inline-block;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25));animation:dg-bob 1.3s ease-in-out infinite}
.dg-emoji--pop{animation:dg-trophy .7s cubic-bezier(.2,1.5,.4,1) both}
.dg-emoji--shake{animation:dg-shake .6s ease-in-out both}
.dg-title{position:relative;z-index:2;margin:6px 0 0;font-size:25px;font-weight:900;letter-spacing:.3px;line-height:1.1}
.dg-sub{position:relative;z-index:2;margin:6px 0 0;font-size:13px;opacity:.92;font-weight:600}
.dg-close{position:absolute;z-index:5;top:12px;right:12px;width:32px;height:32px;border:0;border-radius:50%;
  background:rgba(255,255,255,.24);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
.dg-close:active{background:rgba(255,255,255,.4)}
.dg-body{position:relative;padding:2px 20px 22px;text-align:center}
.dg-prize{display:inline-block;margin-top:2px;padding:9px 16px;border-radius:999px;font-weight:900;font-size:15px;color:#4a2b00;
  background:linear-gradient(180deg,#FFE27A,#FFC21F);box-shadow:0 6px 16px rgba(255,170,0,.35),inset 0 1px 0 rgba(255,255,255,.7)}
.dg-min{margin:7px 0 0;font-size:12px;color:#7a7785;font-weight:600}
.dg-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0 0}
.dg-step{background:#FFF4EC;border-radius:16px;padding:10px 4px 9px;font-size:11px;font-weight:800;color:#8a3a14;line-height:1.25}
.dg-step b{display:block;font-size:21px;margin-bottom:3px}
.dg-btn{position:relative;display:block;width:100%;margin-top:18px;padding:16px;border:0;border-radius:18px;cursor:pointer;
  font-size:17px;font-weight:900;letter-spacing:.3px;color:#fff;background:linear-gradient(180deg,#FF5A2B,#F0300A);
  box-shadow:0 10px 24px rgba(255,59,20,.38),inset 0 1px 0 rgba(255,255,255,.35);animation:dg-glow 1.8s ease-in-out infinite;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation}
.dg-btn:active{transform:scale(.97)}
.dg-btn[disabled]{opacity:.65;animation:none}
.dg-btn--dark{background:linear-gradient(180deg,#34323d,#1c1b22);box-shadow:0 8px 18px rgba(0,0,0,.25);animation:none}
.dg-foot{margin:12px 0 0;font-size:11px;line-height:1.5;color:#9a97a6}
.dg-trow{display:flex;align-items:center;justify-content:space-between;margin:0 2px 7px;font-weight:900}
.dg-time{font-size:22px;color:#FF3B14;font-variant-numeric:tabular-nums}
.dg-time.dg-low{color:#E11D1D;animation:dg-blink .5s steps(2) infinite}
.dg-count{font-size:14px;color:#55525f;background:#F3F1F6;border-radius:999px;padding:4px 12px}
.dg-bar{height:10px;border-radius:999px;background:#EFEDF3;overflow:hidden}
.dg-bar>i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#FFB300,#FF3B14);transition:width .1s linear}
.dg-bar.dg-low>i{background:linear-gradient(90deg,#FF5A5A,#E11D1D)}
.dg-road{position:relative;height:84px;margin-top:14px;border-radius:22px;overflow:hidden;background:#2d2c36;
  box-shadow:inset 0 3px 10px rgba(0,0,0,.35)}
.dg-lane{position:absolute;left:0;right:-60px;top:50%;height:4px;margin-top:-2px;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.75) 0 26px,transparent 26px 56px);animation:dg-lane .45s linear infinite}
.dg-rider{position:absolute;top:50%;margin-top:-26px;font-size:42px;line-height:52px;transition:left .17s cubic-bezier(.3,1.5,.5,1);
  filter:drop-shadow(0 4px 4px rgba(0,0,0,.4));animation:dg-wobble .35s ease-in-out infinite alternate}
.dg-puff{position:absolute;top:50%;margin-top:-4px;font-size:20px;opacity:0;animation:dg-puff .45s ease-out both;pointer-events:none}
.dg-house{position:absolute;right:10px;top:50%;margin-top:-22px;font-size:38px;line-height:44px}
.dg-house.dg-near{animation:dg-bob .5s ease-in-out infinite}
.dg-dots{display:flex;justify-content:center;gap:9px;margin:14px 0 2px}
.dg-dot{width:14px;height:14px;border-radius:50%;background:#E6E3EC;transition:all .15s}
.dg-dot.dg-on{background:#FF3B14;transform:scale(1.18);box-shadow:0 0 0 4px rgba(255,59,20,.18)}
.dg-tapwrap{position:relative;display:flex;justify-content:center;margin-top:10px;height:150px;align-items:center}
.dg-tapwrap:before{content:"";position:absolute;width:132px;height:132px;border-radius:50%;border:3px solid rgba(255,59,20,.4);animation:dg-ring 1.1s ease-out infinite}
.dg-tap{position:relative;width:128px;height:128px;border:0;border-radius:50%;cursor:pointer;color:#fff;font-weight:900;font-size:26px;letter-spacing:1px;
  background:radial-gradient(circle at 35% 28%,#FF8A4D 0%,#FF3B14 55%,#D92507 100%);
  box-shadow:0 12px 26px rgba(255,59,20,.45),inset 0 -6px 0 rgba(0,0,0,.14),inset 0 3px 0 rgba(255,255,255,.3);
  user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .06s}
.dg-tap:active{transform:scale(.9)}
.dg-spin{width:44px;height:44px;margin:28px auto 8px;border-radius:50%;border:5px solid #EEE;border-top-color:#FF3B14;animation:dg-rot .8s linear infinite}
.dg-ticket{position:relative;margin-top:6px;padding:14px 12px 12px;border-radius:18px;background:#FFF5EC;border:2px dashed rgba(255,59,20,.55)}
.dg-ticket small{display:block;font-size:10px;font-weight:900;letter-spacing:1.6px;color:#B4562F}
.dg-code{display:block;margin-top:3px;font-size:27px;font-weight:900;letter-spacing:3px;color:#FF3B14;font-variant-numeric:tabular-nums}
.dg-copy{margin-top:9px;padding:7px 18px;border:0;border-radius:999px;font-size:12px;font-weight:900;color:#fff;background:#FF3B14;cursor:pointer}
.dg-copy.dg-done{background:#17A34A}
.dg-text{margin:4px 0 0;font-size:14px;line-height:1.55;color:#4c4a56;font-weight:600}
.dg-confetti{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}
.dg-confetti i{position:absolute;top:-14px;width:8px;height:14px;border-radius:2px;animation:dg-fall 2.6s linear infinite}
@keyframes dg-fade{from{opacity:0}to{opacity:1}}
@keyframes dg-pop{0%{opacity:0;transform:translateY(24px) scale(.9)}100%{opacity:1;transform:none}}
@keyframes dg-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes dg-wobble{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes dg-trophy{0%{transform:scale(.2) rotate(-25deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes dg-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px) rotate(-6deg)}40%{transform:translateX(8px) rotate(5deg)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}
@keyframes dg-glow{0%,100%{box-shadow:0 10px 24px rgba(255,59,20,.38),inset 0 1px 0 rgba(255,255,255,.35)}50%{box-shadow:0 10px 34px rgba(255,59,20,.65),inset 0 1px 0 rgba(255,255,255,.35)}}
@keyframes dg-lane{from{transform:translateX(0)}to{transform:translateX(-56px)}}
@keyframes dg-puff{0%{opacity:.9;transform:translateX(8px) scale(.6)}100%{opacity:0;transform:translateX(-22px) scale(1.4)}}
@keyframes dg-ring{0%{transform:scale(.9);opacity:.9}100%{transform:scale(1.28);opacity:0}}
@keyframes dg-blink{50%{opacity:.35}}
@keyframes dg-rot{to{transform:rotate(360deg)}}
@keyframes dg-fall{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(520px) rotate(620deg);opacity:.9}}
@media (prefers-reduced-motion:reduce){.dg-card,.dg-overlay,.dg-emoji,.dg-btn,.dg-lane,.dg-rider,.dg-tapwrap:before,.dg-confetti i{animation:none!important}}
`;

const CONFETTI_COLORS = ['#FF3B14', '#FFC21F', '#17A34A', '#2F80ED', '#BB6BD9', '#FF8A00'];
const Confetti: React.FC = () => (
  <div className="dg-confetti" aria-hidden="true">
    {Array.from({ length: 26 }, (_, i) => (
      <i
        key={i}
        style={{
          left: `${(i * 37) % 100}%`,
          background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          animationDelay: `${((i * 53) % 14) / 10}s`,
          animationDuration: `${2.1 + ((i * 29) % 12) / 10}s`,
          transform: `rotate(${(i * 47) % 360}deg)`,
          width: i % 3 === 0 ? 6 : 8,
          height: i % 2 === 0 ? 14 : 9,
        }}
      />
    ))}
  </div>
);

const XIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const DashGameView: React.FC<DashViewProps> = p => {
  const { phase } = p;
  const showClose = phase === 'intro' || phase === 'won' || phase === 'lost' || phase === 'message';
  const progress = Math.min(1, p.taps / p.tapsNeeded);
  const low = p.leftMs / p.totalMs < 0.3;
  const minText = p.minOrder > 0 ? `on orders of ৳${p.minOrder}+` : 'on any order';

  return (
    <div className="dg-overlay" role="dialog" aria-modal="true">
      <style>{CSS}</style>
      <div className="dg-card">
        {showClose && (
          <button type="button" className="dg-close" onClick={p.onClose} aria-label="Close">
            <XIcon />
          </button>
        )}
        {phase === 'won' && <Confetti />}

        {/* ---------------- intro ---------------- */}
        {phase === 'intro' && (
          <>
            <div className="dg-hero">
              <span className="dg-emoji">🛵</span>
              <h2 className="dg-title">10-SECOND DASH</h2>
              <p className="dg-sub">Get the rider home and win a treat!</p>
              <div className="dg-curve" />
            </div>
            <div className="dg-body">
              <span className="dg-prize">🎁 Win {p.prize}</span>
              <p className="dg-min">{minText}</p>
              <div className="dg-steps">
                <div className="dg-step"><b>👆</b>Tap {p.tapsNeeded} times</div>
                <div className="dg-step"><b>⏱️</b>in 10 seconds</div>
                <div className="dg-step"><b>🏠</b>Rider gets home</div>
              </div>
              <button type="button" className="dg-btn" onClick={p.onStart} disabled={p.busy}>
                {p.busy ? 'Starting…' : "Let's go! ⚡"}
              </button>
              <p className="dg-foot">
                One play per week for each customer. A loss uses this week's play. Only the first {p.weeklyLimit} players each week can join.
              </p>
            </div>
          </>
        )}

        {/* ---------------- playing ---------------- */}
        {phase === 'playing' && (
          <>
            <div className="dg-hero dg-hero--compact">
              <h2 className="dg-title">TAP TAP TAP! ⚡</h2>
              <p className="dg-sub">Get the rider home before time runs out</p>
              <div className="dg-curve" />
            </div>
            <div className="dg-body">
              <div className="dg-trow">
                <span className={`dg-time${low ? ' dg-low' : ''}`}>⏱ {(p.leftMs / 1000).toFixed(1)}s</span>
                <span className="dg-count">
                  {p.taps} / {p.tapsNeeded}
                </span>
              </div>
              <div className={`dg-bar${low ? ' dg-low' : ''}`}>
                <i style={{ width: `${Math.max(0, Math.min(100, (p.leftMs / p.totalMs) * 100))}%` }} />
              </div>
              <div className="dg-road">
                <div className="dg-lane" />
                {p.taps > 0 && (
                  <span key={p.taps} className="dg-puff" style={{ left: `calc(8px + (100% - 16px - 46px - 46px) * ${progress} - 18px)` }}>
                    💨
                  </span>
                )}
                <span className="dg-rider" style={{ left: `calc(8px + (100% - 16px - 46px - 46px) * ${progress})` }}>
                  🛵
                </span>
                <span className={`dg-house${p.taps >= p.tapsNeeded - 1 ? ' dg-near' : ''}`}>🏠</span>
              </div>
              <div className="dg-dots">
                {Array.from({ length: p.tapsNeeded }, (_, i) => (
                  <span key={i} className={`dg-dot${i < p.taps ? ' dg-on' : ''}`} />
                ))}
              </div>
              <div className="dg-tapwrap">
                <button
                  type="button"
                  className="dg-tap"
                  onPointerDown={e => {
                    e.preventDefault();
                    p.onTap();
                  }}
                >
                  TAP
                </button>
              </div>
            </div>
          </>
        )}

        {/* ---------------- saving ---------------- */}
        {phase === 'saving' && (
          <div className="dg-body" style={{ padding: '30px 20px 36px' }}>
            <div className="dg-spin" />
            <p className="dg-text">Saving your result…</p>
          </div>
        )}

        {/* ---------------- won ---------------- */}
        {phase === 'won' && p.reward && (
          <>
            <div className="dg-hero">
              <span className="dg-emoji dg-emoji--pop">🏆</span>
              <h2 className="dg-title">YOU WON!</h2>
              <p className="dg-sub">Smooth ride! Here is your treat</p>
              <div className="dg-curve" />
            </div>
            <div className="dg-body">
              <span className="dg-prize">🎁 {p.reward.prize}</span>
              <p className="dg-min">
                {p.reward.minOrder > 0 ? `on orders of ৳${p.reward.minOrder}+` : 'on any order'} · enter the code at checkout
              </p>
              <div className="dg-ticket" style={{ marginTop: 14 }}>
                <small>YOUR CODE</small>
                <span className="dg-code">{p.reward.code}</span>
                <button type="button" className={`dg-copy${p.copied ? ' dg-done' : ''}`} onClick={p.onCopy}>
                  {p.copied ? 'Copied ✓' : 'Copy code'}
                </button>
              </div>
              <p className="dg-foot" style={{ marginTop: 10 }}>
                Valid till {p.reward.validTill} · one use · only for your account. You can find it again in Offers.
              </p>
              <button type="button" className="dg-btn" onClick={p.onShop} style={{ marginTop: 12 }}>
                Order now 🍔
              </button>
            </div>
          </>
        )}

        {/* ---------------- lost ---------------- */}
        {phase === 'lost' && (
          <>
            <div className="dg-hero dg-hero--lost">
              <span className="dg-emoji dg-emoji--shake">😅</span>
              <h2 className="dg-title">SO CLOSE!</h2>
              <p className="dg-sub">The rider ran out of time</p>
              <div className="dg-curve" />
            </div>
            <div className="dg-body">
              <p className="dg-text">Do not worry, you get a new try every week.{p.nextGame ? ` Next game: ${p.nextGame}.` : ''}</p>
              <button type="button" className="dg-btn dg-btn--dark" onClick={p.onClose}>
                OK
              </button>
            </div>
          </>
        )}

        {/* ---------------- message ---------------- */}
        {phase === 'message' && (
          <>
            <div className="dg-hero dg-hero--compact">
              <span className="dg-emoji">🛵</span>
              <div className="dg-curve" />
            </div>
            <div className="dg-body">
              <p className="dg-text">{p.message}</p>
              <button type="button" className="dg-btn" onClick={p.canRetry ? p.onRetry : p.onClose} style={{ animation: 'none' }}>
                {p.canRetry ? 'Retry' : 'OK'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
