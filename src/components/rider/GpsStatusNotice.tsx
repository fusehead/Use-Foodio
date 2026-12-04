import React from 'react';
import { useRider } from '../../context/RiderContext';

/**
 * Tells an online rider why they are not getting requests when the phone's location is blocked, unavailable,
 * still being found, or the signal was lost. Requests are matched to the rider's live position, so without it
 * nothing is shown.
 */
export const GpsStatusNotice: React.FC = () => {
  const { riderStatus, activeDelivery, riderPos, gpsState } = useRider();
  if (riderStatus !== 'online' || activeDelivery) return null;

  let text: string | null = null;
  if (gpsState === 'denied') {
    text = 'Location is blocked. Allow location for Foodio Rider, otherwise you will not receive delivery requests.';
  } else if (gpsState === 'unsupported') {
    text = 'This device cannot share location, so delivery requests cannot be matched to you.';
  } else if (!riderPos) {
    text = 'Finding your location... You get requests from restaurants near you.';
  } else if (gpsState === 'idle') {
    text = 'GPS signal lost. Move to an open area and make sure location is on, otherwise you may miss delivery requests.';
  }
  if (!text) return null;

  return (
    <div className="bg-amber-500/10 border border-amber-500/30 text-amber-700 text-xs font-semibold rounded-2xl px-4 py-3">
      {text}
    </div>
  );
};
