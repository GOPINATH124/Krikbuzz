import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMatches } from '../services/api.js';
import { groupMatches, mapMatch } from '../utils/matchMapper.js';
import { useAsync } from './useAsync.js';

/**
 * Fetches matches, maps/groups them, and refreshes quietly every 10s
 * while the tab is visible (without flashing skeletons or wiping data on error).
 */
export function useMatches(pollMs = 10000) {
  const { data: initialData, loading, error, reload } = useAsync(
    () => getMatches(),
    []
  );
  const [liveData, setLiveData] = useState(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (initialData) {
      setLiveData(initialData);
      hasLoadedRef.current = true;
    }
  }, [initialData]);

  const quietRefresh = useCallback(async () => {
    if (document.visibilityState === 'hidden') return;
    if (!hasLoadedRef.current) return;
    try {
      const fresh = await getMatches();
      setLiveData(fresh);
    } catch {
      // Keep existing data on quiet refresh failure.
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(quietRefresh, pollMs);
    return () => clearInterval(timer);
  }, [quietRefresh, pollMs]);

  const grouped = useMemo(() => {
    const raw = liveData || [];
    const mapped = raw.map(mapMatch);
    return groupMatches(mapped);
  }, [liveData]);

  return {
    live: grouped.live,
    upcoming: grouped.upcoming,
    completed: grouped.completed,
    loading: loading && !hasLoadedRef.current,
    error: !hasLoadedRef.current ? error : null,
    reload,
  };
}
