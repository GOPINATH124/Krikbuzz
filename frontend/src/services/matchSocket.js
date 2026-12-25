import { normalizeBall } from '../utils/ballMapper.js';

const BACKOFF_MS = [1000, 2000, 4000, 8000, 10000];
const WATCHDOG_MS = 20000;

/**
 * Framework-free WebSocket manager with replay, de-duplication, gap REST fallback,
 * pending commentary buffer, exponential backoff + jitter, and watchdog timer.
 */
export class MatchSocket {
  constructor({
    wsUrl,
    matchId,
    initialSeq = 0,
    fetchMissingBalls = null,
    WebSocketImpl = globalThis.WebSocket,
    onStatusChange = null,
    onEvent = null,
  }) {
    this.wsUrl = String(wsUrl || '').replace(/\/+$/, '');
    this.matchId = matchId;
    this.lastSeq = Number.isInteger(Number(initialSeq)) ? Number(initialSeq) : 0;
    this.fetchMissingBalls = fetchMissingBalls;
    this.WebSocketImpl = WebSocketImpl;
    this.onStatusChange = onStatusChange;
    this.onEvent = onEvent;

    this.ws = null;
    this.closed = false;
    this.hasConnectedOnce = false;
    this.failedAttempts = 0;
    this.status = 'connecting';
    this.reconnectTimer = null;
    this.watchdogTimer = null;
    this.resetBackoffTimer = null;
    this.gapFetching = false;
    this.pendingCommentary = new Map();
    this.listeners = new Map();

    this._handleOnline = () => {
      if (!this.closed) this.reconnectNow();
    };
    this._handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        this._clearWatchdog();
      } else if (!this.closed) {
        this._resetWatchdog();
        if (!this.ws || this.ws.readyState > 1) {
          this.reconnectNow();
        }
      }
    };
  }

  subscribe(type, handler) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type).add(handler);
    return () => {
      this.listeners.get(type)?.delete(handler);
    };
  }

  _emit(type, payload) {
    const set = this.listeners.get(type);
    if (set) {
      for (const fn of set) fn(payload);
    }
    this.onEvent?.(type, payload);
  }

  _setStatus(next) {
    this.status = next;
    this.onStatusChange?.(next);
  }

  _clearTimers() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
    if (this.resetBackoffTimer) clearTimeout(this.resetBackoffTimer);
    this.reconnectTimer = null;
    this.watchdogTimer = null;
    this.resetBackoffTimer = null;
  }

  _clearWatchdog() {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  _resetWatchdog() {
    this._clearWatchdog();
    if (this.closed) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    this.watchdogTimer = setTimeout(() => {
      // Silent dead socket: force close to trigger reconnect.
      if (this.ws && this.ws.readyState <= 1) {
        this.ws.close(4000, 'Watchdog timeout');
      }
    }, WATCHDOG_MS);
  }

  connect() {
    if (this.closed || !this.wsUrl || !this.WebSocketImpl) return;
    this._clearTimers();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', this._handleOnline);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._handleVisibility);
    }

    this._setStatus(this.hasConnectedOnce ? 'reconnecting' : 'connecting');
    const url = `${this.wsUrl}/ws?matchId=${encodeURIComponent(this.matchId)}&since=${this.lastSeq}`;
    const ws = new this.WebSocketImpl(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.closed || this.ws !== ws) return;
      this.hasConnectedOnce = true;
      this._resetWatchdog();
      // Reset backoff only after connection stays open > 10s.
      this.resetBackoffTimer = setTimeout(() => {
        this.failedAttempts = 0;
      }, 10000);
    };

    ws.onmessage = (event) => {
      if (this.closed || this.ws !== ws) return;
      this._resetWatchdog();
      void this._handleMessage(event.data);
    };

    ws.onerror = () => {
      // onclose usually follows, triggering reconnect.
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this._clearWatchdog();
      if (this.resetBackoffTimer) {
        clearTimeout(this.resetBackoffTimer);
        this.resetBackoffTimer = null;
      }
      if (this.closed) return;

      this.failedAttempts += 1;
      this._setStatus(this.failedAttempts >= 5 ? 'offline' : 'reconnecting');
      this._scheduleReconnect();
    };
  }

  async _handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    switch (msg.type) {
      case 'hello':
        this._setStatus('live');
        break;
      case 'ball':
        await this._handleBall(msg);
        break;
      case 'commentary': {
        const seq = Number(msg.seq);
        const text = typeof msg.text === 'string' ? msg.text : '';
        if (!Number.isInteger(seq)) break;
        if (seq > this.lastSeq) {
          this.pendingCommentary.set(seq, text);
        }
        this._emit('commentary', { seq, text });
        break;
      }
      case 'chat':
        this._emit('chat', msg);
        break;
      case 'leaderboard':
        this._emit('leaderboard', msg);
        break;
      default:
        break;
    }
  }

  async _handleBall(raw) {
    const ball = normalizeBall(raw);
    if (!ball) return;
    if (ball.seq <= this.lastSeq) return;

    // Detect gap and recover once via REST fallback.
    if (ball.seq > this.lastSeq + 1 && this.fetchMissingBalls && !this.gapFetching) {
      this.gapFetching = true;
      try {
        const missing = await this.fetchMissingBalls(this.matchId, this.lastSeq);
        const ordered = (missing || [])
          .map(normalizeBall)
          .filter((b) => b && b.seq > this.lastSeq)
          .sort((a, b) => a.seq - b.seq);

        for (const m of ordered) {
          this._emitSingleBall(m);
        }
      } catch {
        // Continue with current ball if REST fallback fails.
      } finally {
        this.gapFetching = false;
      }
    }

    if (ball.seq > this.lastSeq) {
      this._emitSingleBall(ball);
    }
  }

  _emitSingleBall(ball) {
    if (this.pendingCommentary.has(ball.seq)) {
      ball.commentary = this.pendingCommentary.get(ball.seq);
      this.pendingCommentary.delete(ball.seq);
    }
    this.lastSeq = ball.seq;
    this._emit('ball', ball);
  }

  _scheduleReconnect() {
    if (this.closed) return;
    const idx = Math.min(Math.max(this.failedAttempts - 1, 0), BACKOFF_MS.length - 1);
    const base = BACKOFF_MS[idx];
    const jitter = Math.floor(Math.random() * base * 0.3);
    this.reconnectTimer = setTimeout(() => {
      if (!this.closed) this.connect();
    }, base + jitter);
  }

  reconnectNow() {
    if (this.closed) return;
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.close(1000, 'Manual reconnect');
    }
    this.connect();
  }

  // Dev helper: abnormally closes socket to trigger replay reconnect.
  simulateDisconnect() {
    if (this.closed || !this.ws) return;
    this.ws.close(4001, 'Simulated disconnect');
  }

  close() {
    this.closed = true;
    this._clearTimers();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this._handleOnline);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._handleVisibility);
    }
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.close(1000, 'Client closed');
    }
    this.listeners.clear();
  }
}
