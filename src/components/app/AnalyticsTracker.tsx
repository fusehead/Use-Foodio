import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { initAnalytics, trackScreen, setAnalyticsUser } from '../../services/analytics';

/**
 * Starts Google Analytics, logs a screen view on every page change (a single-page app never reloads, so Google
 * cannot see page changes on its own) and links events to the logged-in customer.
 * Restaurant / rider / admin accounts are not linked to a user id on purpose (only their screens are counted).
 */
export const AnalyticsTracker: React.FC = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackScreen(pathname);
  }, [pathname]);

  useEffect(() => {
    setAnalyticsUser(user?.id || null);
  }, [user?.id]);

  return null;
};
