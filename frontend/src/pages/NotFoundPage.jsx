import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card.jsx';

export function NotFoundPage() {
  return (
    <Card style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
      <h1 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-3xl)' }}>404 — Page Not Found</h1>
      <p className="muted" style={{ margin: '0 0 var(--space-4)' }}>
        That delivery went wide of the boundary.
      </p>
      <Link to="/" className="kb-btn kb-btn-primary">Back to Home</Link>
    </Card>
  );
}
