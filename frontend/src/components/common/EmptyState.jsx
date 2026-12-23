import { Inbox } from 'lucide-react';
import { Card } from './Card.jsx';

export function EmptyState({ title = 'Nothing here yet', description = '', action = null }) {
  return (
    <Card style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
      <Inbox size={32} style={{ color: 'var(--muted)', marginBottom: 'var(--space-2)' }} />
      <h3 style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--text-xl)' }}>{title}</h3>
      {description ? <p className="muted" style={{ margin: 0 }}>{description}</p> : null}
      {action ? <div style={{ marginTop: 'var(--space-4)' }}>{action}</div> : null}
    </Card>
  );
}
