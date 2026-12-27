// Replace the mock source below with WebSocket {"type":"chat",...} messages in the integration step.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { USE_MOCK } from '../config/env.js';
import { getChatMessages, sendChat } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { mergeMessages, normalizeText, validateMessage } from '../utils/chat.js';

const MOCK_FAN_LINES = [
  'What a shot!',
  'Bowlers need a wicket right now.',
  'Great energy in the stadium today!',
  'I picked 6-10 for this over.',
];

export function useChat(matchId = 'demo') {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [retryAfter, setRetryAfter] = useState(0);
  const [blocked, setBlocked] = useState('');
  const localSendTimesRef = useRef([]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const seed = await getChatMessages(matchId);
      const normalized = (seed || []).map((m) => ({
        ...m,
        id: String(m.id || m._id),
        name: m.name || m.userName || 'Fan',
      }));
      setMessages(mergeMessages([], normalized));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // Mock-only ambient fan chatter (disabled when VITE_USE_MOCK is false).
  useEffect(() => {
    if (!USE_MOCK) return undefined;
    let idx = 0;
    const timer = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      const now = new Date().toISOString();
      const fake = {
        id: `mock-live-${Date.now()}`,
        userId: `mock-fan-${idx % 3}`,
        name: ['Aarav', 'Priya', 'Rohan'][idx % 3],
        text: MOCK_FAN_LINES[idx % MOCK_FAN_LINES.length],
        createdAt: now,
      };
      idx += 1;
      setMessages((prev) => mergeMessages(prev, [fake]));
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Countdown timer for 429 Retry-After.
  useEffect(() => {
    if (retryAfter <= 0) return undefined;
    const timer = setInterval(() => {
      setRetryAfter((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryAfter]);

  const send = useCallback(
    async (rawText) => {
      setBlocked('');
      setError(null);

      if (!isAuthenticated) {
        navigate('/login', { state: { from: location.pathname } });
        return false;
      }

      const validationErr = validateMessage(rawText);
      if (validationErr) {
        setError({ message: validationErr });
        return false;
      }

      // Subtle UI-side rate guard (server remains the real limit).
      const now = Date.now();
      localSendTimesRef.current = localSendTimesRef.current.filter((t) => t > now - 10000);
      if (localSendTimesRef.current.length >= 5) {
        const waitSec = Math.max(
          1,
          Math.ceil((localSendTimesRef.current[0] + 10000 - now) / 1000)
        );
        setRetryAfter(waitSec);
        return false;
      }

      setSending(true);
      try {
        // No optimistic add: only append after the server accepts with 201.
        const clean = normalizeText(rawText);
        const res = await sendChat(matchId, clean);
        const rawMsg = res?.message || res;
        const msg = {
          ...rawMsg,
          id: String(rawMsg.id || rawMsg._id),
          name: rawMsg.name || rawMsg.userName || 'Fan',
        };
        localSendTimesRef.current.push(Date.now());
        setMessages((prev) => mergeMessages(prev, [msg]));
        return true;
      } catch (err) {
        if (err?.status === 401) {
          navigate('/login', { state: { from: location.pathname } });
        } else if (err?.status === 429) {
          setRetryAfter(err.retryAfter || 10);
        } else if (err?.status === 422) {
          setBlocked('Message blocked by moderation. Please keep it friendly.');
        } else if (err?.status === 0) {
          setError({ status: 0, message: 'Cannot reach the server, try again' });
        } else {
          setError({ status: err?.status, message: err?.message || 'Could not send message.' });
        }
        return false;
      } finally {
        setSending(false);
      }
    },
    [isAuthenticated, location.pathname, matchId, navigate]
  );

  return {
    messages,
    loading,
    error,
    send,
    sending,
    retryAfter,
    blocked,
    clearBlocked: () => setBlocked(''),
    reload: loadInitial,
  };
}
