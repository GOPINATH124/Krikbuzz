import { useBackendHealth } from '../../hooks/useBackendHealth.js';

export function BackendBanner() {
  const status = useBackendHealth();

  if (status !== 'offline') return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        background: 'var(--live)',
        color: '#ffffff',
        textAlign: 'center',
        padding: '0.4rem 0.75rem',
        fontSize: '0.82rem',
        fontWeight: 600,
      }}
    >
      Can&apos;t reach the server. Retrying...
    </div>
  );
}
