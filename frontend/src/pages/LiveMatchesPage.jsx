import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '../components/common/Card.jsx';
import { Chip } from '../components/common/Chip.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { MatchCard } from '../components/match/MatchCard.jsx';
import { UpcomingTile } from '../components/match/UpcomingTile.jsx';
import { useMatches } from '../hooks/useMatches.js';

const FILTERS = ['live', 'upcoming', 'completed'];

export function LiveMatchesPage() {
  const { live, upcoming, completed, loading, error, reload } = useMatches();
  const [searchParams, setSearchParams] = useSearchParams();
  const [devMode, setDevMode] = useState('normal');

  const rawFilter = searchParams.get('filter');
  const validFilter = FILTERS.includes(rawFilter) ? rawFilter : null;

  const isLoading = devMode === 'loading' || (devMode === 'normal' && loading);
  const effectiveError =
    devMode === 'error'
      ? { status: 0, message: 'Cannot reach the server' }
      : devMode === 'normal'
        ? error
        : null;

  const lists = {
    live: devMode === 'empty' ? [] : live,
    upcoming: devMode === 'empty' ? [] : upcoming,
    completed: devMode === 'empty' ? [] : completed,
  };

  // Default to "live", or fall back to "upcoming" if no live matches exist.
  const activeFilter =
    validFilter || (lists.live.length > 0 || isLoading ? 'live' : 'upcoming');

  useEffect(() => {
    if (!validFilter && !isLoading) {
      setSearchParams({ filter: activeFilter }, { replace: true });
    }
  }, [validFilter, isLoading, activeFilter, setSearchParams]);

  const activeList = lists[activeFilter] || [];

  function handleSelectFilter(filter) {
    setSearchParams({ filter });
  }

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Live Matches</h1>

        {import.meta.env.DEV ? (
          <div className="dev-state-bar" aria-label="Developer view state toggle">
            <span>Dev:</span>
            {['normal', 'loading', 'empty', 'error'].map((mode) => (
              <button
                key={mode}
                type="button"
                className="kb-btn"
                style={{
                  minHeight: '32px',
                  padding: '0 0.6rem',
                  fontSize: '0.72rem',
                  borderColor: devMode === mode ? 'var(--accent)' : 'var(--line)',
                }}
                onClick={() => setDevMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div role="group" aria-label="Match status filter" style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <Chip pressed={activeFilter === 'live'} onClick={() => handleSelectFilter('live')}>
          Live ({lists.live.length})
        </Chip>
        <Chip pressed={activeFilter === 'upcoming'} onClick={() => handleSelectFilter('upcoming')}>
          Upcoming ({lists.upcoming.length})
        </Chip>
        <Chip pressed={activeFilter === 'completed'} onClick={() => handleSelectFilter('completed')}>
          Completed ({lists.completed.length})
        </Chip>
      </div>

      <section aria-live="polite" aria-label={`${activeFilter} matches (${activeList.length})`}>
        {effectiveError ? (
          <ErrorState
            message={
              effectiveError.status === 0
                ? 'Cannot reach the server'
                : effectiveError.message || 'Unable to load matches.'
            }
            onRetry={() => {
              setDevMode('normal');
              reload();
            }}
          />
        ) : isLoading ? (
          <div className="matches-grid">
            <Card><Skeleton height={130} /></Card>
            <Card><Skeleton height={130} /></Card>
            <Card><Skeleton height={130} /></Card>
          </div>
        ) : activeList.length === 0 ? (
          <EmptyState
            title={`No ${activeFilter} matches right now`}
            description="Try another filter tab to see available fixtures."
          />
        ) : (
          <div className="matches-grid">
            {activeList.map((match, idx) =>
              activeFilter === 'upcoming' ? (
                <UpcomingTile key={match.id} match={match} index={idx} />
              ) : (
                <MatchCard
                  key={match.id}
                  match={match}
                  variant={activeFilter === 'completed' ? 'result' : 'compact'}
                />
              )
            )}
          </div>
        )}
      </section>
    </div>
  );
}
