import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getLeaderboard, submitPrediction } from '../services/api.js';
import { useMatchFeed } from './useMatchFeed.js';
import { useAuth } from '../context/AuthContext.jsx';
import { nextOver, overStatus } from '../utils/predictions.js';

export function usePredictions(matchId = 'demo') {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { balls, status: feedStatus } = useMatchFeed(matchId);

  const [myPredictions, setMyPredictions] = useState({});
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const refreshLeaderboard = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const entries = await getLeaderboard(matchId);
      setLeaderboard(entries);
      setLoadError(null);
    } catch (err) {
      if (!quiet) setLoadError(err);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    refreshLeaderboard(false);
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshLeaderboard(true);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [refreshLeaderboard]);

  const targetBase = nextOver(balls);
  const targetKey = `${targetBase.innings}:${targetBase.over}`;
  const targetOverState = overStatus(balls, targetBase.innings, targetBase.over);
  const target = {
    ...targetBase,
    locked: targetOverState !== 'open',
  };

  const myPrediction = myPredictions[targetKey] || null;
  const me = user ? leaderboard.find((e) => e.userId === user.id) || null : null;

  const submit = useCallback(
    async (bucket) => {
      setError(null);
      if (!isAuthenticated) {
        navigate('/login', { state: { from: location.pathname } });
        return null;
      }

      setSubmitting(true);
      try {
        // No optimistic UI: only mark submitted after server returns 201.
        const res = await submitPrediction(matchId, {
          innings: target.innings,
          over: target.over,
          bucket,
        });
        const saved = res?.prediction || { innings: target.innings, over: target.over, bucket };
        setMyPredictions((prev) => ({
          ...prev,
          [`${saved.innings}:${saved.over}`]: saved,
        }));
        return saved;
      } catch (err) {
        if (err?.status === 401) {
          navigate('/login', { state: { from: location.pathname } });
          return null;
        }
        if (err?.status === 409) {
          setError(err.message || 'This over has already started or was already predicted.');
        } else if (err?.status === 0) {
          setError('Cannot reach the server, try again');
        } else {
          setError(err?.message || 'Could not submit prediction.');
        }
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [isAuthenticated, location.pathname, matchId, navigate, target.innings, target.over]
  );

  const history = Object.values(myPredictions).sort((a, b) => b.over - a.over);

  return {
    target,
    myPrediction,
    history,
    points: me?.points ?? 0,
    rank: me?.rank ?? null,
    totalFans: leaderboard.length,
    submit,
    submitting,
    error,
    loadError,
    loading,
    feedStatus,
    reload: () => refreshLeaderboard(false),
  };
}
