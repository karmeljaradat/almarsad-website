import { Navigate } from 'react-router-dom';
import { useAuth, type AdminRole } from './AuthContext';

const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-10 h-10 rounded-full border-4 border-accent border-t-transparent animate-spin" />
  </div>
);

interface AdminProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: AdminRole[];
}

export const AdminProtectedRoute = ({ children, allowedRoles }: AdminProtectedRouteProps) => {
  const { adminUser, isLoading } = useAuth();
  if (isLoading) return <LoadingSpinner />;
  if (!adminUser) return <Navigate to="/admin/login" replace />;
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(adminUser.role)) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <>{children}</>;
};