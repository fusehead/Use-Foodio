import React from 'react';

interface RiderAvatarProps {
  src?: string;
  name?: string;
  className?: string;
  textClassName?: string;
}

/**
 * The rider's own uploaded photo. If there is none, shows the first letter of the name on a plain tile
 * (never a stock or placeholder photo).
 */
export const RiderAvatar: React.FC<RiderAvatarProps> = ({ src, name, className = 'w-10 h-10 rounded-full', textClassName = 'text-sm bg-neutral-200 text-neutral-600' }) => {
  if (src) {
    return <img loading="lazy" decoding="async" src={src} alt={name || 'Rider'} className={`${className} object-cover shrink-0`} />;
  }
  const letter = (name || '').trim().charAt(0).toUpperCase() || 'R';
  return (
    <div
      className={`${className} shrink-0 flex items-center justify-center font-extrabold ${textClassName}`}
      aria-label={name || 'Rider'}
    >
      {letter}
    </div>
  );
};
