// WebSocket hub for broadcasting live ball events to subscribed clients.
class WsHub {
  constructor() {
    // Map<matchId, Set<WebSocket>>
    this.rooms = new Map();
  }

  subscribe(matchId, ws) {
    if (!this.rooms.has(matchId)) {
      this.rooms.set(matchId, new Set());
    }
    this.rooms.get(matchId).add(ws);
  }

  unsubscribe(matchId, ws) {
    const room = this.rooms.get(matchId);
    if (!room) return;
    room.delete(ws);
    if (room.size === 0) this.rooms.delete(matchId);
  }

  publishBall(matchId, ball) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify({ type: 'ball', ...ball });
    for (const client of room) {
      if (client.readyState === 1) {
        client.send(payload);
      }
    }
  }
}

export const wsHub = new WsHub();
