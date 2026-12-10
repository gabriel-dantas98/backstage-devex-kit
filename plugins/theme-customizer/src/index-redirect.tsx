import { Navigate, useLocation } from 'react-router-dom';

/** `yarn start` has no page at `/`. Send that request to the customizer. */
export const ThemeIndexRedirect = () => {
  const { pathname } = useLocation();
  if (pathname !== '/') return null;
  return <Navigate to="/theme-customizer" replace />;
};
