import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { isAudioLocked, unlockAudio } from '../../services/alertSound';

/** Small bar shown only when the browser is still blocking sound (needs one tap after opening the app). */
export const SoundGate: React.FC = () => {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const check = () => setLocked(isAudioLocked());
    const t = setTimeout(check, 800);
    const i = setInterval(check, 2000);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, []);

  if (!locked) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        await unlockAudio();
        setLocked(isAudioLocked());
      }}
      className="fixed bottom-20 lg:bottom-4 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FF3B14] text-white text-xs font-bold shadow-xl cursor-pointer"
    >
      <Volume2 className="w-4 h-4" />
      <span>Tap to turn on order alert sound</span>
    </button>
  );
};
