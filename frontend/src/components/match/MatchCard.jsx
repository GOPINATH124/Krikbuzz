import { Link } from 'react-router-dom';
import { Card } from '../common/Card.jsx';
import { LiveBadge } from '../common/LiveBadge.jsx';
import { TeamCrest } from '../common/TeamCrest.jsx';
import { ScoreLine } from './ScoreLine.jsx';
import { StatusText } from './StatusText.jsx';

export function MatchCard({ match, variant = 'compact' }) {
  if (!match) return null;
  const [home, away] = match.teams;
  const ariaLabel = `${home.name} versus ${away.name}, ${match.status}, ${match.score.runs} for ${match.score.wickets}`;

  if (variant === 'featured') {
    return (
      <Link to={`/match/${encodeURIComponent(match.id)}`} className="match-link-card" aria-label={ariaLabel}>
        <Card style={{ display: 'grid', gap: 'var(--space-3)', padding: 'var(--space-5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
            {match.status === 'live' ? (
              <LiveBadge />
            ) : (
              <span className="muted" style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase' }}>
                {match.status}
              </span>
            )}
            <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>
              {match.format} • {match.venue}
            </span>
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
                <TeamCrest code={home.code} name={home.name} color={home.crestColor} size={48} />
                <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>{home.code}</div>
              </div>
              <span className="muted font-display" style={{ fontSize: 'var(--text-lg)' }}>VS</span>
              <div style={{ textAlign: 'center' }}>
                <TeamCrest code={away.code} name={away.name} color={away.crestColor} size={48} />
                <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>{away.code}</div>
              </div>
            </div>

            <ScoreLine score={match.score} size="lg" />
          </div>

          <StatusText match={match} />
        </Card>
      </Link>
    );
  }

  if (variant === 'result') {
    return (
      <Link to={`/match/${encodeURIComponent(match.id)}`} className="match-link-card" aria-label={ariaLabel}>
        <Card style={{ display: 'grid', gap: 'var(--space-2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>{match.format} • {match.venue}</span>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--gold)' }}>RESULT</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <TeamCrest code={home.code} name={home.name} color={home.crestColor} size={32} />
              <span className="font-display" style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>
                {home.code} vs {away.code}
              </span>
              <TeamCrest code={away.code} name={away.name} color={away.crestColor} size={32} />
            </div>
            <ScoreLine score={match.score} size="sm" />
          </div>
          <StatusText match={match} />
        </Card>
      </Link>
    );
  }

  // compact variant
  return (
    <Link to={`/match/${encodeURIComponent(match.id)}`} className="match-link-card" aria-label={ariaLabel}>
      <Card style={{ display: 'grid', gap: 'var(--space-2)', height: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {match.status === 'live' ? (
            <LiveBadge />
          ) : (
            <span className="muted" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>
              {match.status.toUpperCase()}
            </span>
          )}
          <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>{match.format}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <TeamCrest code={home.code} name={home.name} color={home.crestColor} size={32} />
          <span className="font-display" style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>
            {home.code} vs {away.code}
          </span>
          <TeamCrest code={away.code} name={away.name} color={away.crestColor} size={32} />
        </div>

        {match.status !== 'upcoming' ? <ScoreLine score={match.score} size="sm" /> : null}
        <StatusText match={match} />
      </Card>
    </Link>
  );
}
