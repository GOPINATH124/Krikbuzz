const stripTrailingSlash = (url = '') => String(url).replace(/\/+$/, '');

function deriveWsUrl(apiUrl) {
  if (!apiUrl) return '';
  if (apiUrl.startsWith('https://')) return `wss://${apiUrl.slice('https://'.length)}`;
  if (apiUrl.startsWith('http://')) return `ws://${apiUrl.slice('http://'.length)}`;
  return apiUrl;
}

const rawApiUrl = import.meta.env.VITE_API_URL || '';
const rawWsUrl = import.meta.env.VITE_WS_URL || '';

if (import.meta.env.DEV && !rawApiUrl) {
  console.error('[env] Missing VITE_API_URL in frontend/.env (falling back to localhost:4000).');
}

export const API_URL = stripTrailingSlash(rawApiUrl || 'http://localhost:4000');

let resolvedWs = stripTrailingSlash(rawWsUrl || deriveWsUrl(API_URL));
if (
  import.meta.env.PROD &&
  typeof window !== 'undefined' &&
  window.location.protocol === 'https:' &&
  resolvedWs.startsWith('ws://')
) {
  console.error('[env] Insecure ws:// URL refused on an https:// page. Use wss:// in VITE_WS_URL.');
  resolvedWs = '';
}

export const WS_URL = resolvedWs;
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
