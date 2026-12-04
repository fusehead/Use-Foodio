import React from 'react';
import { useRider } from '../../context/RiderContext';

/** Short message at the top of the rider screens (replaces browser alert() pop-ups). Hides itself after a few seconds. */
export const RiderToast: React.FC = () => {
  const { toast } = useRider();
  if (!toast) return null;
  return (
    <div className="fixed top-4 inset-x-0 z-[100] flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
      <div className="max-w-md w-full bg-[#111418] text-white text-xs font-semibold rounded-2xl px-4 py-3 shadow-2xl border border-orange-500/40">
        {toast}
      </div>
    </div>
  );
};
