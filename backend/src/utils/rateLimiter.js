/**
 * In-memory sliding-window rate limiter per user.
 * Note: For horizontal scaling across multiple server instances, replace this
 * Map with a shared Redis sliding-window store.
 */
export function createSlidingWindowLimiter({ windowMs = 10000, maxRequests = 5 } = {}) {
  const hits = new Map();

  function middleware(req, res, next) {
    const key = req.user?.id || req.ip || 'anonymous';
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (hits.get(key) || []).filter((ts) => ts > windowStart);

    if (timestamps.length >= maxRequests) {
      const oldest = timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: `Rate limit exceeded. Try again in ${retryAfterSec}s.`,
        },
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    return next();
  }

  middleware.reset = () => hits.clear();
  return middleware;
}
