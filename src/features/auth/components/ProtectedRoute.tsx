import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserRole } from '@/types/database';
import { useAuth } from '@/app/providers/AuthProvider';

interface ProtectedRouteProps {
  requiredRole?: UserRole;
}

export function ProtectedRoute({ requiredRole }: ProtectedRouteProps) {
  const { loading, user, profile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-white border-t-transparent" />
          <p className="text-xs font-medium text-[var(--text-muted)]">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile || !profile.is_active) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requiredRole && profile.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
