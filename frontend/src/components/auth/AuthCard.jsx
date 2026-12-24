import { Card } from '../common/Card.jsx';

export function AuthCard({ title, subtitle, children }) {
  return (
    <div style={{ maxWidth: 440, width: '100%', margin: '0 auto', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <Card style={{ display: 'grid', gap: 'var(--space-4)', padding: 'var(--space-5)' }}>
        <div style={{ textAlign: 'center', display: 'grid', gap: 4 }}>
          <div
            className="font-display"
            style={{ fontSize: 'var(--text-lg)', fontWeight: 800, color: 'var(--accent)', letterSpacing: '0.06em' }}
          >
            KRIKBUZZ LIVE
          </div>
          <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>{title}</h1>
          {subtitle ? (
            <p className="muted" style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {children}
      </Card>
    </div>
  );
}
