import { useEffect, useState } from 'react';
import { USE_MOCK } from '../config/env.js';
import { getHealth } from '../services/api.js';

export function useBackendHealth(intervalMs = 20000) {
  const [status, setStatus] = useState(USE_MOCK ? 'online' : 'checking');

  useEffect(() => {
    if (USE_MOCK) {
      setStatus('online');
      return undefined;
    }

    let active = true;
    let timerId = null;

    async function check() {
      if (document.visibilityState === 'hidden') return;
      try {
        await getHealth();
        if (active) setStatus('online');
      } catch {
        if (active) setStatus('offline');
      }
    }

    function startPolling() {
      if (timerId) clearInterval(timerId);
      timerId = setInterval(check, intervalMs);
    }

    function handleVisibility() {
      if (document.visibilityState === 'hidden') {
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
      } else {
        check();
        startPolling();
      }
    }

    check();
    startPolling();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      if (timerId) clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs]);

  return status;
}
