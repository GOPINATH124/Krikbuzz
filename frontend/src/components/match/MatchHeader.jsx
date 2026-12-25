import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell } from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { TeamCrest } from '../common/TeamCrest.jsx';
import { requiredRate } from '../../utils/cricket.js';

const STATUS_META = {
  live: { label: 'Live', color: 'var(--live)' },
  connecting: { label: 'Connecting', color: 'var(--gold)' },
  reconnecting: { label: 'Reconnecting', color: 'var(--accent)' },
  offline: { label: 'Offline', color: 'var(--muted)' },
};

export const MatchHeader = memo(function MatchHeader({ match, score, status = 'live', target = null, legalBallsLeft = null }) {
  const navigate = useNavigate();
  const [home, away] = match.teams;
  const meta = STATUS_META[status] || STATUS_META.offline;

  const showChase = target !== null && legalBallsLeft !== null && legalBallsLeft > 0;
  const needed = showChase ? Math.max(0, target - score.runs) : 0;
  const rrr = showChase ? requiredRate(target, score.runs, legalBallsLeft) : null;

  return (
    <header className="match-sticky-header" aria-label="Match scoreboard header">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
        <Button variant="icon" aria-label="Go back" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
        </Button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span className="conn-pill" role="status">
            <span className="conn-dot" style={{ background: meta.color }} aria-hidden="true" />
            <span>{meta.label}</span>
          </span>
          <Button variant="icon" aria-label="Match notifications">
            <Bell size={18} />
          </Button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div style={{ textAlign: 'center' }}>
            <TeamCrest code={home.code} name={home.name} color={home.crestColor} size={40} />
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>{home.code}</div>
          </div>
          <span className="muted font-display" style={{ fontSize: 'var(--text-lg)' }}>vs</span>
          <div style={{ textAlign: 'center' }}>
            <TeamCrest code={away.code} name={away.name} color={away.crestColor} size={40} />
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>{away.code}</div>
          </div>
        </div>

        <div aria-live="polite" style={{ textAlign: 'right' }}>
          <div
            className="tabular-score"
            style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}
          >
            {score.runs}/{score.wickets}
          </div>
          <div className="muted tabular-score" style={{ fontSize: 'var(--text-xs)' }}>
            {score.overs} ov • RR {score.runRate}
          </div>
        </div>
      </div>

      {showChase ? (
        <div
          style={{
            marginTop: 'var(--space-2)',
            fontSize: 'var(--text-sm)',
            color: 'var(--success)',
            fontWeight: 600,
          }}
        >
          Target {target} • needs {needed} runs in {legalBallsLeft} balls (RRR {rrr})
        </div>
      ) : null}
    </header>
  );
});
