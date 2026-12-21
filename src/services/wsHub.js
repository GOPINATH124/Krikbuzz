import { WebSocket, WebSocketServer } from 'ws';
import { store } from '../store/index.js';

// Format a stored ball document into the exact WebSocket event contract.
export function formatBallEvent(ball) {
  return {
    type: 'ball',
    seq: ball.seq,
    matchId: ball.matchId,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ballInOver,
    runs: ball.runs,
    extras: ball.extras,
    extraType: ball.extraType || null,
    isWicket: Boolean(ball.isWicket),
    batsman: ball.batsman,
    bowler: ball.bowler,
    commentary: ball.commentary,
    totalRuns: ball.totalRuns,
    totalWickets: ball.totalWickets,
    timestamp: ball.createdAt || new Date().toISOString(),
  };
}

class WsHub {
  constructor() {
    this.wss = null;
    // Map<matchId, Set<WebSocket>>
    this.rooms = new Map();
  }

  attach(httpServer) {
    this.wss = new WebSocketServer({ noServer: true });

    httpServer.on('upgrade', (request, socket, head) => {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
      if (url.pathname !== '/ws') {
        socket.destroy();
        return;
      }

      this.wss.handleUpgrade(request, socket, head, (ws) => {
        this.wss.emit('connection', ws, url);
      });
    });

    this.wss.on('connection', async (ws, url) => {
      const matchId = url.searchParams.get('matchId') || 'demo';
      const rawSince = Number(url.searchParams.get('since'));
      const since = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;

      if (!this.rooms.has(matchId)) {
        this.rooms.set(matchId, new Set());
      }
      this.rooms.get(matchId).add(ws);

      ws.on('close', () => {
        const room = this.rooms.get(matchId);
        if (room) {
          room.delete(ws);
          if (room.size === 0) this.rooms.delete(matchId);
        }
      });

      // Replay missed balls with seq > since immediately on connect.
      try {
        const missedBalls = await store.getBallsSince(matchId, since);
        for (const ball of missedBalls) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(formatBallEvent(ball)));
          }
        }
      } catch (err) {
        console.error('[ws] replay error:', err.message);
      }
    });
  }

  broadcastBall(matchId, ball) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify(formatBallEvent(ball));
    for (const client of room) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  close() {
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    this.rooms.clear();
  }
}

export const wsHub = new WsHub();
