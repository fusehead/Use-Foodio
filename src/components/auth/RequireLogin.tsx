import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/** Only logged-in customers may open the wrapped page; everyone else is sent to log in / sign up, then brought back. */
export const RequireLogin: React.FC<{ children: React.ReactElement; reason?: string }> = ({ children, reason = 'checkout' }) => {
  const { isLoggedIn } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search, reason }} />;
  }
  return children;
};
