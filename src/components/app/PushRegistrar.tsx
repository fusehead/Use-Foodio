import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { APP_MODE } from '../../appMode';
import { registerPush } from '../../services/pushNotifications';
import { subscribePortalSession, MerchantProfile, RiderProfile } from '../../services/portalAuth';

/**
 * Android apps only: once someone is logged in, register this phone for push notifications,
 * and open the page a notification points to when the user taps it.
 */
export const PushRegistrar: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Customer app
  useEffect(() => {
    if (APP_MODE === 'customer' && user?.id) registerPush({ app: 'customer', uid: user.id });
  }, [user?.id]);

  // Restaurant / rider apps (Firebase-authenticated portal accounts)
  useEffect(() => {
    if (APP_MODE !== 'restaurant' && APP_MODE !== 'rider') return;
    const role = APP_MODE === 'restaurant' ? 'partner' : 'rider';
    return subscribePortalSession(role, profile => {
      if (!profile) return;
      const ownerId = role === 'partner' ? (profile as MerchantProfile).restaurantId : (profile as RiderProfile).riderId;
      registerPush({ app: APP_MODE as 'restaurant' | 'rider', uid: profile.uid, ownerId });
    });
  }, []);

  // Tap on a notification -> open its page (only in-app paths like /offers, never other websites)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const link = (e as CustomEvent).detail?.link;
      if (typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')) navigate(link);
    };
    window.addEventListener('foodio_push_open', onOpen);
    return () => window.removeEventListener('foodio_push_open', onOpen);
  }, [navigate]);

  return null;
};
