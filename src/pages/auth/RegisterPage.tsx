import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/** Sign-up and log-in are now one screen (mobile number + SMS code). Old /register links land there. */
export const RegisterPage: React.FC = () => {
  const location = useLocation();
  return <Navigate to="/login" state={location.state} replace />;
};
