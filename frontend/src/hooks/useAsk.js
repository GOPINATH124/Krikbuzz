import { useCallback, useRef, useState } from 'react';
import { askMatch } from '../services/api.js';
import { isLikelyEmpty } from '../utils/ask.js';

const MAX_THREAD_ITEMS = 50;

export function useAsk(matchId = 'demo') {
  const [thread, setThread] = useState([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(null);
  const lastQuestionRef = useRef('');

  const ask = useCallback(
    async (rawQuestion) => {
      if (asking) return;
      const question = String(rawQuestion || '').trim();
      if (isLikelyEmpty(question)) return;

      setError(null);
      lastQuestionRef.current = question;

      const userItem = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: question,
        status: 'done',
      };

      setThread((prev) => [...prev, userItem].slice(-MAX_THREAD_ITEMS));
      setAsking(true);

      try {
        // Display answer EXACTLY as returned by the server.
        const answer = await askMatch(matchId, question);
        const botItem = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: String(answer || ''),
          status: 'done',
        };
        setThread((prev) => [...prev, botItem].slice(-MAX_THREAD_ITEMS));
      } catch (err) {
        const msg =
          err?.status === 0
            ? 'I could not reach the server'
            : err?.message || 'Could not answer right now.';
        setError(msg);
        const errItem = {
          id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: msg,
          status: 'error',
          retryQuestion: question,
        };
        setThread((prev) => [...prev, errItem].slice(-MAX_THREAD_ITEMS));
      } finally {
        setAsking(false);
      }
    },
    [asking, matchId]
  );

  const retry = useCallback(
    (question) => {
      const q = question || lastQuestionRef.current;
      if (q) ask(q);
    },
    [ask]
  );

  return { thread, asking, error, ask, retry };
}
