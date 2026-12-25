/**
 * Pure cache policy used by the service worker and unit tested in Vitest.
 * Returns "cache-swr" for safe public read endpoints, or "never-cache" otherwise.
 */
export function classifyRequest(urlString, method = 'GET', hasAuthHeader = false) {
  if (String(method).toUpperCase() !== 'GET') return 'never-cache';
  if (hasAuthHeader) return 'never-cache';

  let pathname = '';
  try {
    const parsed = new URL(urlString, 'http://localhost');
    if (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') return 'never-cache';
    pathname = parsed.pathname;
  } catch {
    return 'never-cache';
  }

  // Never cache sensitive or user-specific endpoints.
  if (
    pathname.startsWith('/api/auth/') ||
    pathname.includes('/chat') ||
    pathname.includes('/ask') ||
    pathname.includes('/predictions') ||
    pathname.includes('/leaderboard') ||
    pathname.includes('/simulate')
  ) {
    return 'never-cache';
  }

  // Allow stale-while-revalidate for public match list and ball history.
  if (pathname === '/api/matches' || /^\/api\/matches\/[^/]+\/balls$/.test(pathname)) {
    return 'cache-swr';
  }

  return 'never-cache';
}
