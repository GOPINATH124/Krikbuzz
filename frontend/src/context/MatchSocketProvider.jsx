import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { USE_MOCK, WS_URL } from '../config/env.js';
import { getBalls } from '../services/api.js';
import { MatchSocket } from '../services/matchSocket.js';

const MatchSocketContext = createContext(null);

export function MatchSocketProvider({ matchId = 'demo', children }) {
  const [status, setStatus] = useState(USE_MOCK ? 'live' : 'connecting');
  const [lastSeq, setLastSeq] = useState(0);
  const socketRef = useRef(null);

  useEffect(() => {
    if (USE_MOCK || !WS_URL) {
      setStatus('live');
      return undefined;
    }

    const socket = new MatchSocket({
      wsUrl: WS_URL,
      matchId,
      initialSeq: 0,
      fetchMissingBalls: getBalls,
      onStatusChange: (nextStatus) => setStatus(nextStatus),
      onEvent: (type, payload) => {
        if (type === 'ball' && payload?.seq) {
          setLastSeq((prev) => Math.max(prev, payload.seq));
        }
      },
    });

    socketRef.current = socket;
    socket.connect();

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [matchId]);

  const subscribe = useCallback((type, handler) => {
    if (!socketRef.current) return () => {};
    return socketRef.current.subscribe(type, handler);
  }, []);

  const reconnectNow = useCallback(() => {
    socketRef.current?.reconnectNow();
  }, []);

  const simulateDisconnect = useCallback(() => {
    socketRef.current?.simulateDisconnect();
  }, []);

  return (
    <MatchSocketContext.Provider
      value={{ status, lastSeq, subscribe, reconnectNow, simulateDisconnect }}
    >
      {children}
    </MatchSocketContext.Provider>
  );
}

export function useMatchSocket() {
  return useContext(MatchSocketContext);
}
