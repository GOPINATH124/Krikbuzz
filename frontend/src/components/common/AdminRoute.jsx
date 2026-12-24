import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card } from './Card.jsx';

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (!isAdmin) {
    return (
      <Card style={{ textAlign: 'center', padding: 'var(--space-6)', maxWidth: 460, margin: '0 auto' }}>
        <ShieldAlert size={36} style={{ color: 'var(--live)', marginBottom: 'var(--space-2)' }} />
        <h1 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-2xl)' }}>Admins only</h1>
        <p className="muted" style={{ margin: '0 0 var(--space-4)' }}>
          Your account does not have permission to view this page.
        </p>
        <Link to="/" className="kb-btn kb-btn-primary">Back to Home</Link>
      </Card>
    );
  }

  return children;
}
