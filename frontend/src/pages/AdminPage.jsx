import { useState } from 'react';
import { Play, Square, StepForward } from 'lucide-react';
import { FormError } from '../components/auth/FormError.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { simulate } from '../services/api.js';

export function AdminPage() {
  const [busyAction, setBusyAction] = useState(null);
  const [running, setRunning] = useState(null);
  const [lastSeq, setLastSeq] = useState(null);
  const [error, setError] = useState('');

  async function handleAction(action) {
    setError('');
    setBusyAction(action);
    try {
      const res = await simulate('demo', action);
      if (typeof res?.running === 'boolean') setRunning(res.running);
      if (res?.ball?.seq) setLastSeq(res.ball.seq);
    } catch (err) {
      if (err?.status === 403) {
        setError('Your account does not have permission');
      } else if (err?.status === 0) {
        setError('Cannot reach the server, check your connection');
      } else {
        setError(err?.message || 'Simulator command failed.');
      }
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)', maxWidth: 640 }}>
      <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Admin panel</h1>

      <Card style={{ display: 'grid', gap: 'var(--space-3)' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>Match simulator</h2>
          <p className="muted" style={{ margin: '2px 0 0', fontSize: 'var(--text-xs)' }}>
            Controls are enforced on the server.
          </p>
        </div>

        <FormError message={error} />

        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <Button
            variant="primary"
            loading={busyAction === 'start'}
            disabled={busyAction !== null && busyAction !== 'start'}
            onClick={() => handleAction('start')}
          >
            <Play size={16} /> Start
          </Button>
          <Button
            loading={busyAction === 'stop'}
            disabled={busyAction !== null && busyAction !== 'stop'}
            onClick={() => handleAction('stop')}
          >
            <Square size={16} /> Stop
          </Button>
          <Button
            loading={busyAction === 'step'}
            disabled={busyAction !== null && busyAction !== 'step'}
            onClick={() => handleAction('step')}
          >
            <StepForward size={16} /> Next ball
          </Button>
        </div>

        <div
          role="status"
          aria-live="polite"
          style={{
            padding: 'var(--space-2) var(--space-3)',
            borderRadius: '10px',
            background: 'var(--surface-2)',
            fontSize: 'var(--text-sm)',
          }}
        >
          Status:{' '}
          <strong>
            {running === null ? 'Ready' : running ? 'Running' : 'Stopped'}
          </strong>
          {lastSeq !== null ? ` · Latest seq #${lastSeq}` : ''}
        </div>
      </Card>
    </div>
  );
}
