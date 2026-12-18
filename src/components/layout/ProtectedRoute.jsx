import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../common/Loader';
import Button from '../common/Button';

/** requireStaff: if true, only is_staff users may pass; others are redirected home. */
export default function ProtectedRoute({ requireStaff = false }) {
  const { isAuthenticated, isLoading, authCheckError, user, refreshUser } = useAuth();
  const location = useLocation();

  if (isLoading) return <Loader fullPage label="Checking your session" />;

  if (authCheckError && !isAuthenticated) {
    return (
      <div className="page-container" role="alert">
        <p>We couldn’t verify your session. Your sign-in may still be active.</p>
        <Button onClick={refreshUser}>Try again</Button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireStaff && !user?.is_staff) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
