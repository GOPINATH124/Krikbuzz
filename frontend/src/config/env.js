const stripTrailingSlash = (url = '') => String(url).replace(/\/+$/, '');

const rawApiUrl = import.meta.env.VITE_API_URL || '';
const rawWsUrl = import.meta.env.VITE_WS_URL || '';

if (import.meta.env.DEV && (!rawApiUrl || !rawWsUrl)) {
  console.error(
    '[env] Missing VITE_API_URL or VITE_WS_URL in frontend/.env (falling back to defaults).'
  );
}

export const API_URL = stripTrailingSlash(rawApiUrl || 'http://localhost:4000');
export const WS_URL = stripTrailingSlash(rawWsUrl || 'ws://localhost:4000');
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
