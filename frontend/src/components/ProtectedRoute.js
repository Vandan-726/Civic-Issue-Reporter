import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children, requireAuth = true, requireRole = null, redirectTo = '/login' }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '3rem' }}>
        <p>Loading...</p>
      </div>
    );
  }

  // Check if authentication is required
  if (requireAuth && !isAuthenticated()) {
    return <Navigate to={redirectTo} replace />;
  }

  // Check if specific role is required
  if (requireRole && user?.role !== requireRole) {
    // Redirect admins to admin dashboard, others to home
    const fallbackRedirect = user?.role === 'admin' ? '/admin/dashboard' : '/';
    return <Navigate to={fallbackRedirect} replace />;
  }

  return children;
};

export default ProtectedRoute;
