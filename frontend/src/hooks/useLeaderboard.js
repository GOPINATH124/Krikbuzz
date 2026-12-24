import { useCallback, useEffect, useRef, useState } from 'react';
import { getLeaderboard } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Fetches and quietly refreshes the per-match leaderboard every 15s while visible.
 * Later, refresh when a {type:'leaderboard'} WebSocket message arrives.
 */
export function useLeaderboard(matchId = 'demo', pollMs = 15000) {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedRef = useRef(false);

  const fetchBoard = useCallback(
    async (quiet = false) => {
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const list = await getLeaderboard(matchId);
        setEntries(Array.isArray(list) ? list : []);
        hasLoadedRef.current = true;
      } catch (err) {
        if (!quiet || !hasLoadedRef.current) {
          setError(err);
        }
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [matchId]
  );

  useEffect(() => {
    fetchBoard(false);
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchBoard(true);
      }
    }, pollMs);
    return () => clearInterval(timer);
  }, [fetchBoard, pollMs]);

  const me = user ? entries.find((e) => e.userId === user.id) || null : null;

  return {
    entries,
    me,
    loading: loading && !hasLoadedRef.current,
    error: !hasLoadedRef.current ? error : null,
    reload: () => fetchBoard(false),
  };
}
