import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLeaderboard } from '../hooks/useLeaderboard.js';

function initials(name = '?') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

export function LeaderboardPage() {
  const { user } = useAuth();
  const { entries, me, loading, error, reload } = useLeaderboard('demo');

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  // Visual podium order: 2nd | 1st | 3rd (safe when fewer than 3 entries).
  const podiumSlots = [
    { entry: top3[1] || null, pos: 2, cls: 'podium-2', label: '2nd' },
    { entry: top3[0] || null, pos: 1, cls: 'podium-1', label: '1st' },
    { entry: top3[2] || null, pos: 3, cls: 'podium-3', label: '3rd' },
  ].filter((slot) => slot.entry !== null);

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Leaderboard</h1>
        <p className="muted" style={{ margin: '2px 0 0', fontSize: 'var(--text-sm)' }}>
          This match
        </p>
      </div>

      {error ? (
        <ErrorState
          message={
            error.status === 0
              ? 'Cannot reach the server'
              : error.message || 'Unable to load leaderboard.'
          }
          onRetry={reload}
        />
      ) : loading ? (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          <Card><Skeleton height={150} /></Card>
          <Card><Skeleton height={54} /></Card>
          <Card><Skeleton height={54} /></Card>
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          title="No predictions scored yet. Be the first!"
          description="Submit your prediction for the next over to appear on the board."
          action={
            <Link to="/predictions" className="kb-btn kb-btn-primary">
              Go to Predictions
            </Link>
          }
        />
      ) : (
        <>
          <div className="podium-grid" aria-label="Top predictors podium">
            {podiumSlots.map(({ entry, pos, cls, label }) => {
              const isYou = user && entry.userId === user.id;
              return (
                <div
                  key={entry.userId}
                  className={`podium-card ${cls}${isYou ? ' lb-row-you' : ''}`}
                  aria-label={`Rank ${entry.rank}, ${entry.name}, ${entry.points} points`}
                >
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: pos === 1 ? 'var(--gold)' : 'var(--muted)' }}>
                    {label}
                  </span>
                  <div className="initials-avatar">{initials(entry.name)}</div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>
                    {entry.name}{isYou ? ' (You)' : ''}
                  </div>
                  <div className="tabular-score" style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--accent)' }}>
                    {entry.points} pts
                  </div>
                </div>
              );
            })}
          </div>

          {rest.length > 0 ? (
            <ol
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'grid',
                gap: 'var(--space-2)',
              }}
            >
              {rest.map((entry) => {
                const isYou = user && entry.userId === user.id;
                return (
                  <li key={entry.userId}>
                    <Card
                      className={isYou ? 'lb-row-you' : ''}
                      aria-label={`Rank ${entry.rank}, ${entry.name}, ${entry.points} points`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 'var(--space-3)',
                        padding: 'var(--space-3) var(--space-4)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <span className="tabular-score muted" style={{ minWidth: 24, fontWeight: 700 }}>
                          #{entry.rank}
                        </span>
                        <div className="initials-avatar" style={{ width: 34, height: 34, fontSize: '0.8rem' }}>
                          {initials(entry.name)}
                        </div>
                        <span style={{ fontWeight: 600 }}>
                          {entry.name}
                          {isYou ? (
                            <span style={{ marginLeft: 8, fontSize: 'var(--text-xs)', color: 'var(--accent)', fontWeight: 700 }}>
                              You
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <span className="tabular-score" style={{ fontWeight: 800, color: 'var(--accent)' }}>
                        {entry.points} pts
                      </span>
                    </Card>
                  </li>
                );
              })}
            </ol>
          ) : null}

          {me ? (
            <div className="lb-sticky-me" aria-label="Your position">
              <span style={{ fontWeight: 700 }}>Your position: #{me.rank}</span>
              <span className="tabular-score" style={{ color: 'var(--accent)', fontWeight: 800 }}>
                {me.points} pts
              </span>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
