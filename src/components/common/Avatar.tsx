import React from 'react';

/** The stock photo older accounts were given automatically. It is not a real profile picture, so it is ignored. */
const LEGACY_DEFAULT = 'photo-1534528741775-53994a69daeb';

export const hasRealAvatar = (url?: string | null): url is string => !!url && !url.includes(LEGACY_DEFAULT);

const initialsOf = (name?: string) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] || '' : '')).toUpperCase();
};

interface AvatarProps {
  user?: { name?: string; avatar?: string } | null;
  /** Size / shape classes, e.g. "w-10 h-10 rounded-full" */
  className?: string;
}

/** Shows the customer's own photo, or a clean orange circle with their initials when they have not added one. */
export const Avatar: React.FC<AvatarProps> = ({ user, className = 'w-10 h-10 rounded-full' }) => {
  if (hasRealAvatar(user?.avatar)) {
    return <img loading="lazy" decoding="async" src={user!.avatar} alt={user?.name || ''} className={`${className} object-cover`} referrerPolicy="no-referrer" />;
  }
  return (
    <div
      aria-label={user?.name || 'Profile'}
      className={`${className} bg-gradient-to-br from-[#FF7A00] to-[#FF3B14] text-white font-extrabold flex items-center justify-center shrink-0 select-none`}
      style={{ fontSize: '0.8em' }}
    >
      {initialsOf(user?.name)}
    </div>
  );
};
