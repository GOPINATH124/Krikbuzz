import { useState } from 'react';
import { Card } from '../components/common/Card.jsx';
import { Chip } from '../components/common/Chip.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { SectionHeader } from '../components/common/SectionHeader.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { MatchCard } from '../components/match/MatchCard.jsx';
import { UpcomingTile } from '../components/match/UpcomingTile.jsx';
import { useMatches } from '../hooks/useMatches.js';

function DevStateToggle({ value, onChange }) {
  if (!import.meta.env.DEV) return null;
  return (
    <div className="dev-state-bar" aria-label="Developer view state toggle">
      <span>Dev state:</span>
      {['normal', 'loading', 'empty', 'error'].map((mode) => (
        <button
          key={mode}
          type="button"
          className="kb-btn"
          style={{
            minHeight: '32px',
            padding: '0 0.6rem',
            fontSize: '0.72rem',
            borderColor: value === mode ? 'var(--accent)' : 'var(--line)',
            color: value === mode ? 'var(--accent)' : 'var(--muted)',
          }}
          onClick={() => onChange(mode)}
        >
          {mode}
        </button>
      ))}
    </div>
  );
}

export function HomePage() {
  const { live, upcoming, completed, loading, error, reload } = useMatches();
  const [devMode, setDevMode] = useState('normal');

  const isLoading = devMode === 'loading' || (devMode === 'normal' && loading);
  const effectiveError =
    devMode === 'error'
      ? { status: 0, message: 'Cannot reach the server' }
      : devMode === 'normal'
        ? error
        : null;

  const liveList = devMode === 'empty' ? [] : live;
  const upcomingList = devMode === 'empty' ? [] : upcoming;
  const completedList = devMode === 'empty' ? [] : completed;

  // Prefer "demo" when live, else first live match, else next upcoming match.
  const featured =
    liveList.find((m) => m.id === 'demo') || liveList[0] || upcomingList[0] || null;

  return (
    <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
      {/* Horizontal sport-chip row */}
      <div className="sport-chip-row" role="group" aria-label="Sports filter">
        <Chip pressed>Cricket</Chip>
        <Chip disabled>
          Football <span className="soon-pill">Soon</span>
        </Chip>
        <Chip disabled>
          Basketball <span className="soon-pill">Soon</span>
        </Chip>
        <Chip disabled>
          Tennis <span className="soon-pill">Soon</span>
        </Chip>
      </div>

      <DevStateToggle value={devMode} onChange={setDevMode} />

      {effectiveError ? (
        <ErrorState
          message={
            effectiveError.status === 0
              ? 'Cannot reach the server'
              : effectiveError.message || 'Failed to load matches.'
          }
          onRetry={() => {
            setDevMode('normal');
            reload();
          }}
        />
      ) : (
        <>
          <section aria-label="Featured Match">
            <SectionHeader title="Featured Match" to="/live" />
            {isLoading ? (
              <Card style={{ display: 'grid', gap: 'var(--space-3)', padding: 'var(--space-5)' }}>
                <Skeleton height={20} width="35%" />
                <Skeleton height={48} width="80%" />
                <Skeleton height={18} width="45%" />
              </Card>
            ) : featured ? (
              <MatchCard match={featured} variant="featured" />
            ) : (
              <EmptyState
                title="No live matches right now"
                description="Check back soon or browse upcoming fixtures."
              />
            )}
          </section>

          <section aria-label="Live Matches">
            <SectionHeader title="Live Matches" to="/live?filter=live" />
            {isLoading ? (
              <div className="carousel-row">
                <Card><Skeleton height={110} /></Card>
                <Card><Skeleton height={110} /></Card>
              </div>
            ) : liveList.length > 0 ? (
              <div className="carousel-row" tabIndex={0} aria-label="Live matches carousel">
                {liveList.map((match) => (
                  <MatchCard key={match.id} match={match} variant="compact" />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No live matches right now"
                description="Live fixtures will appear here as soon as play begins."
              />
            )}
          </section>

          <section aria-label="Recent Results">
            <SectionHeader title="Recent Results" to="/live?filter=completed" />
            {isLoading ? (
              <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                <Card><Skeleton height={76} /></Card>
                <Card><Skeleton height={76} /></Card>
              </div>
            ) : completedList.length > 0 ? (
              <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                {completedList.slice(0, 5).map((match) => (
                  <MatchCard key={match.id} match={match} variant="result" />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No recent results yet"
                description="Completed match summaries will show up here."
              />
            )}
          </section>

          <section aria-label="Upcoming Matches">
            <SectionHeader title="Upcoming Matches" to="/live?filter=upcoming" />
            {isLoading ? (
              <div className="carousel-row">
                <Card><Skeleton height={110} /></Card>
                <Card><Skeleton height={110} /></Card>
                <Card><Skeleton height={110} /></Card>
              </div>
            ) : upcomingList.length > 0 ? (
              <div className="carousel-row" tabIndex={0} aria-label="Upcoming matches carousel">
                {upcomingList.map((match, idx) => (
                  <UpcomingTile key={match.id} match={match} index={idx} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No upcoming matches scheduled"
                description="New fixtures will be posted shortly."
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
