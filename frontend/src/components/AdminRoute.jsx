/**
 * Only lets admins through. Guests go to /login; logged-in customers see
 * an "access denied" message. (The backend also checks the role on every
 * admin request, so hiding the page is just for user experience.)
 */
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';
import EmptyState from './EmptyState';

export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader label="Checking your session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) {
    return (
      <div className="container py-5">
        <EmptyState icon="bi-shield-lock" title="Access denied" message="This area is only available to administrators.">
          <Link to="/" className="btn btn-primary">Back to the store</Link>
        </EmptyState>
      </div>
    );
  }
  return children;
}
