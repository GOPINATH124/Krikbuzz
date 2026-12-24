import { AlertTriangle } from 'lucide-react';

export function FormError({ message = '' }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-2) var(--space-3)',
        borderRadius: '10px',
        background: 'rgba(229, 56, 59, 0.16)',
        border: '1px solid rgba(229, 56, 59, 0.45)',
        color: '#ffb4b6',
        fontSize: 'var(--text-sm)',
        fontWeight: 600,
      }}
    >
      <AlertTriangle size={16} aria-hidden="true" style={{ color: 'var(--live)', flexShrink: 0 }} />
      <span>{message}</span>
    </div>
  );
}
