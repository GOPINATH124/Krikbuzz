import { useCallback, useEffect, useRef, useState } from 'react';
import { USE_MOCK, WS_URL } from '../config/env.js';
import { getBalls } from '../services/api.js';
import { MatchSocket } from '../services/matchSocket.js';
import { normalizeBall } from '../utils/ballMapper.js';
import { makeBalls } from '../data/balls.js';
import { ballsForInnings, legalBallCount, wickets } from '../utils/cricket.js';

// Pure helper exported for testing de-duplication and ascending order.
export function mergeBallsUnique(existing, incoming) {
  const bySeq = new Map();
  for (const b of existing) {
    if (Number.isInteger(Number(b?.seq))) bySeq.set(Number(b.seq), b);
  }
  for (const b of incoming) {
    if (Number.isInteger(Number(b?.seq)) && !bySeq.has(Number(b.seq))) {
      bySeq.set(Number(b.seq), b);
    }
  }
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

export function useMatchFeed(matchId = 'demo', { intervalMs = 3000 } = {}) {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const ballsRef = useRef([]);
  const pausedRef = useRef(false);
  const missedQueueRef = useRef([]);
  const reconnectTimerRef = useRef(null);
  const socketRef = useRef(null);

  const applyIncoming = useCallback((incoming) => {
    setBalls((prev) => {
      const next = mergeBallsUnique(prev, incoming);
      ballsRef.current = next;
      return next;
    });
  }, []);

  const applyCommentary = useCallback((seq, text) => {
    setBalls((prev) => {
      const idx = prev.findIndex((b) => b.seq === seq);
      if (idx === -1) return prev;
      const updated = [...prev];
      updated[idx] = { ...updated[idx], commentary: text };
      ballsRef.current = updated;
      return updated;
    });
  }, []);

  const simulateDisconnect = useCallback(
    (pauseMs = 8000) => {
      if (!USE_MOCK) {
        socketRef.current?.simulateDisconnect();
        return;
      }

      if (pausedRef.current) return;
      pausedRef.current = true;
      missedQueueRef.current = [];
      setStatus('reconnecting');

      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = setTimeout(() => {
        const missed = [...missedQueueRef.current].sort((a, b) => a.seq - b.seq);
        missedQueueRef.current = [];
        pausedRef.current = false;
        if (missed.length > 0) applyIncoming(missed);
        setStatus('live');
      }, pauseMs);
    },
    [applyIncoming]
  );

  useEffect(() => {
    let cancelled = false;
    let pollTimer = null;

    setBalls([]);
    ballsRef.current = [];
    pausedRef.current = false;
    missedQueueRef.current = [];
    setStatus('connecting');

    async function init() {
      try {
        const seedRaw = await getBalls(matchId, 0);
        if (cancelled) return;
        const normalized = (seedRaw || []).map(normalizeBall).filter(Boolean);
        // History and socket can overlap: de-duplication by seq makes that harmless.
        applyIncoming(normalized);

        if (USE_MOCK) {
          setStatus('live');
          pollTimer = setInterval(() => {
            if (cancelled) return;
            const currentBalls = [...ballsRef.current, ...missedQueueRef.current];
            const highestSeq =
              currentBalls.length > 0 ? currentBalls[currentBalls.length - 1].seq : 0;
            const activeInnings =
              currentBalls.length > 0 ? currentBalls[currentBalls.length - 1].innings || 1 : 1;
            const inningsBalls = ballsForInnings(currentBalls, activeInnings);
            const [nextBall] = makeBalls(
              matchId,
              1,
              highestSeq + 1,
              legalBallCount(inningsBalls),
              wickets(inningsBalls),
              activeInnings
            );
            if (pausedRef.current) missedQueueRef.current.push(nextBall);
            else applyIncoming([nextBall]);
          }, intervalMs);
          return;
        }

        const initialSeq =
          normalized.length > 0 ? Math.max(...normalized.map((b) => b.seq)) : 0;
        const socket = new MatchSocket({
          wsUrl: WS_URL,
          matchId,
          initialSeq,
          fetchMissingBalls: getBalls,
          onStatusChange: (nextStatus) => {
            if (!cancelled) setStatus(nextStatus);
          },
        });
        socketRef.current = socket;

        socket.subscribe('ball', (ball) => {
          if (!cancelled) applyIncoming([ball]);
        });
        socket.subscribe('commentary', ({ seq, text }) => {
          if (!cancelled) applyCommentary(seq, text);
        });
        socket.connect();
      } catch {
        if (!cancelled) setStatus('offline');
      }
    }

    init();

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [matchId, intervalMs, applyIncoming, applyCommentary]);

  const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
  return { balls, status, lastSeq, simulateDisconnect };
}
