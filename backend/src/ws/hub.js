import { WebSocket, WebSocketServer } from 'ws';
import { matchStore } from '../services/matchStore.js';

export function formatBallMessage(ball) {
  return {
    type: 'ball',
    seq: Number(ball.seq),
    matchId: ball.matchId,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ballInOver,
    runs: ball.runs,
    extras: ball.extras ?? null,
    wicket: ball.wicket ?? null,
    batter: ball.batter,
    bowler: ball.bowler,
    commentary: ball.commentary || '',
    createdAt: ball.createdAt || new Date().toISOString(),
  };
}

class WsHub {
  constructor() {
    this.wss = null;
    this.heartbeatTimer = null;
    // Map<matchId, Set<{ ws, matchId, replaying, buffer, lastSentSeq, isAlive }>>
    this.rooms = new Map();
  }

  attach(httpServer, { heartbeatMs = 30000 } = {}) {
    if (this.wss) return;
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

    this.wss.on('connection', (ws, url) => {
      void this.#handleConnection(ws, url);
    });

    // Ping/pong heartbeat to drop dead sockets.
    this.heartbeatTimer = setInterval(() => {
      for (const room of this.rooms.values()) {
        for (const client of room) {
          if (!client.isAlive) {
            client.ws.terminate();
            this.#removeClient(client);
            continue;
          }
          client.isAlive = false;
          if (client.ws.readyState === WebSocket.OPEN) {
            client.ws.ping();
          }
        }
      }
    }, heartbeatMs);

    if (typeof this.heartbeatTimer.unref === 'function') {
      this.heartbeatTimer.unref();
    }
  }

  async #handleConnection(ws, url) {
    const matchId = url.searchParams.get('matchId') || 'demo';
    const rawSince = Number(url.searchParams.get('since'));
    const since = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;

    // Step 1: Mark client as "replaying" and register in room before querying DB
    // so any live ball published during the query is buffered for this client.
    const client = {
      ws,
      matchId,
      replaying: true,
      buffer: [],
      lastSentSeq: since,
      isAlive: true,
    };

    if (!this.rooms.has(matchId)) {
      this.rooms.set(matchId, new Set());
    }
    this.rooms.get(matchId).add(client);

    ws.on('pong', () => {
      client.isAlive = true;
    });
    ws.on('close', () => this.#removeClient(client));
    ws.on('error', () => this.#removeClient(client));

    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'hello', matchId, since }));
    }

    try {
      // Step 2: Query balls with seq > since in ascending order and send them.
      const missedBalls = await matchStore.getBallsSince(matchId, since);
      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (ball.seq > client.lastSentSeq) {
          ws.send(JSON.stringify(formatBallMessage(ball)));
          client.lastSentSeq = ball.seq;
        }
      }

      // Step 3: Flush buffered live balls with seq > lastSentSeq, then switch to live mode.
      client.buffer.sort((a, b) => a.seq - b.seq);
      for (const bufferedBall of client.buffer) {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (bufferedBall.seq > client.lastSentSeq) {
          ws.send(JSON.stringify(formatBallMessage(bufferedBall)));
          client.lastSentSeq = bufferedBall.seq;
        }
      }
      client.buffer = [];
      client.replaying = false;
    } catch (err) {
      console.error('[ws] replay error:', err.message);
      this.#removeClient(client);
      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, 'Replay failed');
      }
    }
  }

  #removeClient(client) {
    const room = this.rooms.get(client.matchId);
    if (!room) return;
    room.delete(client);
    if (room.size === 0) {
      this.rooms.delete(client.matchId);
    }
  }

  publishBall(matchId, ball) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    let serialized = null;
    for (const client of room) {
      if (client.replaying) {
        client.buffer.push(ball);
        continue;
      }

      if (ball.seq <= client.lastSentSeq) {
        continue;
      }

      if (client.ws.readyState === WebSocket.OPEN) {
        if (!serialized) {
          serialized = JSON.stringify(formatBallMessage(ball));
        }
        client.ws.send(serialized);
        client.lastSentSeq = ball.seq;
      }
    }
  }

  publishLeaderboard(matchId, leaderboard) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify({
      type: 'leaderboard',
      matchId,
      leaderboard,
    });

    for (const client of room) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  publishCommentary(matchId, seq, text) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify({
      type: 'commentary',
      seq: Number(seq),
      text,
    });

    for (const client of room) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  publishChat(matchId, message) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify({
      type: 'chat',
      id: String(message._id),
      matchId: message.matchId,
      userId: message.userId,
      userName: message.userName,
      text: message.text,
      createdAt: message.createdAt || new Date().toISOString(),
    });

    for (const client of room) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  publishCommentary(matchId, seq, text) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify({
      type: 'commentary',
      seq: Number(seq),
      text,
    });

    for (const client of room) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  close() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.wss) {
      for (const room of this.rooms.values()) {
        for (const client of room) {
          client.ws.terminate();
        }
      }
      this.wss.close();
      this.wss = null;
    }
    this.rooms.clear();
  }
}

export const wsHub = new WsHub();
