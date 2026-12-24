import { useEffect, useState } from 'react';
import { usePrevious } from '../../hooks/usePrevious.js';

export function ScoreLine({ score, size = 'md' }) {
  const runs = score?.runs ?? 0;
  const wickets = score?.wickets ?? 0;
  const overs = score?.overs ?? '0.0';
  const runRate = score?.runRate ?? '0.00';

  const prevRuns = usePrevious(runs);
  const [flashing, setFlashing] = useState(false);

  useEffect(() => {
    if (prevRuns !== undefined && prevRuns !== runs) {
      setFlashing(true);
      const timer = setTimeout(() => setFlashing(false), 800);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [runs, prevRuns]);

  const fontSize =
    size === 'lg'
      ? 'var(--text-3xl)'
      : size === 'sm'
        ? 'var(--text-xl)'
        : 'var(--text-2xl)';

  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
      <span
        className={`tabular-score${flashing ? ' score-flash' : ''}`}
        style={{ fontSize, fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}
      >
        {runs}/{wickets}
      </span>
      <span className="muted tabular-score" style={{ fontSize: 'var(--text-sm)' }}>
        ({overs} ov)
      </span>
      <span className="muted tabular-score" style={{ fontSize: 'var(--text-xs)' }}>
        RR {runRate}
      </span>
    </div>
  );
}
