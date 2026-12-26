import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';

/**
 * Android apps: "a new version is available" screen.
 * Firestore settings/appUpdate = { customer: 25, restaurant: 25, rider: 25, force: false }
 * (the numbers are the GitHub Actions run number of the APK that is on the server).
 */
export const UpdateGate: React.FC = () => {
  const env = (import.meta as any).env || {};
  const mode: string = env.VITE_APP_MODE || 'customer';
  const build = Number(env.VITE_BUILD_NUMBER) || 0;
  const [latest, setLatest] = useState(0);
  const [force, setForce] = useState(false);
  const [later, setLater] = useState(false);

  useEffect(() => {
    if (!build) return;
    return onSnapshot(
      doc(db, 'settings', 'appUpdate'),
      snap => {
        setLatest(Number(snap.data()?.[mode]) || 0);
        setForce(snap.data()?.force === true);
      },
      err => console.warn('Update check failed:', err)
    );
  }, [build, mode]);

  if (!build || latest <= build || (later && !force)) return null;

  const file = mode === 'customer' ? 'foodio.apk' : `foodio-${mode}.apk`;
  return (
    <div className="fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center text-center px-8">
      <div className="w-20 h-20 rounded-full border-4 border-orange-100 border-t-[#FF3B14] animate-spin" />
      <h1 className="mt-6 text-2xl font-black text-neutral-900">New version available</h1>
      <p className="mt-2 text-sm text-neutral-500">Download it, then tap Install. Your account and data stay.</p>
      {/* an outside address opens in the phone's browser, which downloads the APK */}
      <button
        type="button"
        onClick={() => (window.location.href = `https://usefoodio.com/download/${file}?v=${latest}`)}
        className="mt-6 w-full max-w-xs rounded-full bg-[#FF3B14] py-3.5 text-white font-bold"
      >
        Update now
      </button>
      {!force && (
        <button type="button" onClick={() => setLater(true)} className="mt-3 text-sm font-bold text-neutral-500">
          Later
        </button>
      )}
    </div>
  );
};
