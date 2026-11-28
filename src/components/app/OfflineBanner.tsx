import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/** Slim red bar at the top when the phone has no internet. */
export const OfflineBanner: React.FC = () => {
  const [online, setOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) return null;
  return (
    <div
      className="fixed top-0 left-0 right-0 z-[60] bg-neutral-900 text-white text-xs font-bold flex items-center justify-center gap-2 py-2"
      style={{ paddingTop: 'calc(var(--sat) + 8px)' }}
      role="status"
    >
      <WifiOff className="w-4 h-4 text-[#FF7A00]" />
      No internet connection
    </div>
  );
};
