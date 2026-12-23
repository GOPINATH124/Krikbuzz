import { AlertTriangle } from 'lucide-react';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load data.',
  onRetry = null,
}) {
  return (
    <Card style={{ textAlign: 'center', padding: 'var(--space-6)', borderColor: 'rgba(229,56,59,0.4)' }}>
      <AlertTriangle size={32} style={{ color: 'var(--live)', marginBottom: 'var(--space-2)' }} />
      <h3 style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--text-xl)' }}>{title}</h3>
      <p className="muted" style={{ margin: 0 }}>{message}</p>
      {onRetry ? (
        <div style={{ marginTop: 'var(--space-4)' }}>
          <Button variant="primary" onClick={onRetry}>Retry</Button>
        </div>
      ) : null}
    </Card>
  );
}
