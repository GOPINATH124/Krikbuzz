import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';

export function OfflineNotice({ message = 'Needs a connection. Changes cannot be sent while offline.' }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-2) var(--space-3)',
        borderRadius: '10px',
        background: 'rgba(229, 181, 59, 0.16)',
        border: '1px solid rgba(229, 181, 59, 0.45)',
        color: 'var(--gold)',
        fontSize: 'var(--text-sm)',
        fontWeight: 600,
      }}
    >
      <WifiOff size={16} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
