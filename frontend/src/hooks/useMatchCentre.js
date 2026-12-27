import { useMemo, useState } from 'react';
import { useMatches } from './useMatches.js';
import { useMatchFeed } from './useMatchFeed.js';
import {
  ballsForInnings,
  batterStats,
  bestBowler,
  boundaryCounts,
  buildBowling,
  buildScorecard,
  currentBatters,
  formatOvers,
  legalBallCount,
  partnership,
  recentOvers,
  runRate,
  runRateByOver,
  topScorer,
  totalRuns,
  wickets,
} from '../utils/cricket.js';

export function useMatchCentre(matchId) {
  const { live, upcoming, completed, loading, error, reload } = useMatches();
  const { balls, status, lastSeq, simulateDisconnect } = useMatchFeed(matchId);
  const [selectedInnings, setSelectedInnings] = useState(1);

  const allMatches = useMemo(
    
    () => [...live, ...upcoming, ...completed],
    [live, upcoming, completed]
  );

  const match = useMemo(
    () => allMatches.find((m) => m.id === matchId) || null,
    [allMatches, matchId]
  );

  const notFound = !loading && !error && allMatches.length > 0 && !match;

  const derived = useMemo(() => {
    const activeInnings = balls.length > 0 ? balls[balls.length - 1].innings || 1 : 1;
    const activeBalls = ballsForInnings(balls, activeInnings);
    const runs = totalRuns(activeBalls);
    const wkts = wickets(activeBalls);
    const legal = legalBallCount(activeBalls);

    const crease = currentBatters(activeBalls);
    const batterRows = [crease.striker, crease.nonStriker]
      .filter(Boolean)
      .map((name) => ({
        ...batterStats(activeBalls, name),
        onStrike: name === crease.striker,
      }));

    const latestBowlerName =
      activeBalls.length > 0 ? activeBalls[activeBalls.length - 1].bowler : null;
    const currentBowler = latestBowlerName
      ? buildBowling(activeBalls, activeInnings).find((b) => b.name === latestBowlerName) || null
      : null;

    return {
      score: {
        runs,
        wickets: wkts,
        overs: formatOvers(legal),
        runRate: runRate(runs, legal),
      },
      currentBatters: batterRows,
      currentBowler,
      partnership: partnership(activeBalls),
      scorecard: buildScorecard(balls, selectedInnings),
      bowling: buildBowling(balls, selectedInnings),
      recentOvers: recentOvers(activeBalls, 2),
      stats: {
        topScorer: topScorer(activeBalls),
        bestBowler: bestBowler(activeBalls),
        boundaries: boundaryCounts(activeBalls),
        runRateByOver: runRateByOver(balls, selectedInnings),
      },
    };
  }, [balls, selectedInnings]);

  return {
    match,
    notFound,
    balls,
    status,
    lastSeq,
    simulateDisconnect,
    loading,
    error,
    reload,
    selectedInnings,
    setSelectedInnings,
    ...derived,
  };
}
