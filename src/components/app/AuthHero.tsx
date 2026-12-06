import React from 'react';

/** Orange hero shown above the login / register sheet in the Android apps. */
export const AuthHero: React.FC<{ label?: string }> = ({ label }) => (
  <div className="text-center text-white px-6" style={{ paddingTop: 'calc(var(--sat) + 36px)', paddingBottom: '28px' }}>
    <span className="inline-flex w-20 h-20 rounded-3xl bg-white items-center justify-center shadow-xl">
      <img loading="lazy" decoding="async" src="/brand/app-icon.png" alt="Foodio" className="w-14 h-auto" />
    </span>
    {label && (
      <div className="mt-3">
        <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold tracking-wide">{label}</span>
      </div>
    )}
  </div>
);
