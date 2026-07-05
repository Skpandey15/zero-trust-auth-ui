import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';

export function ProtectedRoute({
  children,
  authority,
}: {
  children: ReactNode;
  authority?: string;
}) {
  const { authenticated, has, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="center muted">Loading…</div>;

  if (!authenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (authority && !has(authority)) {
    return (
      <div className="card narrow">
        <h2>403 — Forbidden</h2>
        <p className="muted">
          This page requires the <code>{authority}</code> permission, which your account
          doesn&rsquo;t hold.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
