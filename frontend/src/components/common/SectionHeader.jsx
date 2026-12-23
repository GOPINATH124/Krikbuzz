import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export function SectionHeader({ title, to = null, actionLabel = 'See all' }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-3)',
        marginBottom: 'var(--space-3)',
      }}
    >
      <h2 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{title}</h2>
      {to ? (
        <Link
          to={to}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            color: 'var(--accent)',
            fontSize: 'var(--text-sm)',
            fontWeight: 600,
            minHeight: '44px',
          }}
        >
          <span>{actionLabel}</span>
          <ChevronRight size={16} />
        </Link>
      ) : null}
    </div>
  );
}
