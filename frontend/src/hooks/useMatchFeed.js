// Replace the mock source with a WebSocket (/ws?matchId=&since=lastSeq) in the integration step; the returned shape stays the same.
import { useCallback, useEffect, useRef, useState } from 'react';
import { USE_MOCK } from '../config/env.js';
import { getBalls } from '../services/api.js';
import { makeBalls } from '../data/balls.js';
import { legalBallCount } from '../utils/cricket.js';

// Pure helper exported for testing de-duplication and ordering.
export function mergeBallsUnique(existing, incoming) {
  const lastSeq = existing.length > 0 ? existing[existing.length - 1].seq : 0;
  const fresh = incoming
    .filter((b) => Number(b.seq) > lastSeq)
    .sort((a, b) => a.seq - b.seq);

  if (fresh.length === 0) return existing;

  // Guard against duplicates inside `incoming` itself.
  const deduped = [];
  let maxSeen = lastSeq;
  for (const ball of fresh) {
    if (ball.seq > maxSeen) {
      deduped.push(ball);
      maxSeen = ball.seq;
    }
  }
  return [...existing, ...deduped];
}

export function useMatchFeed(matchId = 'demo', { intervalMs = 3000 } = {}) {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const lastSeqRef = useRef(0);
  const ballsRef = useRef([]);
  const pausedRef = useRef(false);
  const missedQueueRef = useRef([]);
  const reconnectTimerRef = useRef(null);

  const applyIncoming = useCallback((incoming) => {
    setBalls((prev) => {
      const next = mergeBallsUnique(prev, incoming);
      ballsRef.current = next;
      lastSeqRef.current = next.length > 0 ? next[next.length - 1].seq : 0;
      return next;
    });
  }, []);

  const simulateDisconnect = useCallback((pauseMs = 8000) => {
    if (pausedRef.current) return;
    pausedRef.current = true;
    missedQueueRef.current = [];
    setStatus('reconnecting');

    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = setTimeout(() => {
      const missed = [...missedQueueRef.current].sort((a, b) => a.seq - b.seq);
      missedQueueRef.current = [];
      pausedRef.current = false;
      if (missed.length > 0) {
        applyIncoming(missed);
      }
      setStatus('live');
    }, pauseMs);
  }, [applyIncoming]);

  useEffect(() => {
    let cancelled = false;
    let pollTimer = null;

    setBalls([]);
    ballsRef.current = [];
    lastSeqRef.current = 0;
    pausedRef.current = false;
    missedQueueRef.current = [];
    setStatus('connecting');

    async function init() {
      try {
        const seed = await getBalls(matchId, 0);
        if (cancelled) return;
        applyIncoming(seed);
        setStatus('live');

        if (USE_MOCK) {
          pollTimer = setInterval(() => {
            if (cancelled) return;
            const currentBalls = [...ballsRef.current, ...missedQueueRef.current];
            const highestSeq =
              currentBalls.length > 0 ? currentBalls[currentBalls.length - 1].seq : 0;
            const [nextBall] = makeBalls(
              matchId,
              1,
              highestSeq + 1,
              legalBallCount(currentBalls)
            );

            if (pausedRef.current) {
              missedQueueRef.current.push(nextBall);
            } else {
              applyIncoming([nextBall]);
            }
          }, intervalMs);
        }
      } catch {
        if (!cancelled) setStatus('offline');
      }
    }

    init();

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    };
  }, [matchId, intervalMs, applyIncoming]);

  const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
  return { balls, status, lastSeq, simulateDisconnect };
}
