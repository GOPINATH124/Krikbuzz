/**
 * Normalize a raw API or WebSocket ball object into the UI's consistent shape.
 * Returns null if the message does not contain a valid integer seq.
 */
export function normalizeBall(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const seq = Number(raw.seq);
  if (!Number.isInteger(seq) || seq < 0) return null;

  return {
    type: 'ball',
    seq,
    matchId: String(raw.matchId || 'demo'),
    innings: Number.isInteger(Number(raw.innings)) ? Number(raw.innings) : 1,
    over: Number.isInteger(Number(raw.over)) ? Number(raw.over) : 0,
    ballInOver: Number.isInteger(Number(raw.ballInOver)) ? Number(raw.ballInOver) : 1,
    runs: Number.isFinite(Number(raw.runs)) ? Number(raw.runs) : 0,
    extras:
      raw.extras && typeof raw.extras === 'object'
        ? {
            type: String(raw.extras.type || 'wide').toLowerCase(),
            runs: Number.isFinite(Number(raw.extras.runs)) ? Number(raw.extras.runs) : 0,
          }
        : null,
    wicket:
      raw.wicket && typeof raw.wicket === 'object'
        ? {
            kind: String(raw.wicket.kind || 'out'),
            playerOut: String(raw.wicket.playerOut || raw.batter || 'Batter'),
          }
        : null,
    batter: String(raw.batter || raw.batsman || 'Batter'),
    bowler: String(raw.bowler || 'Bowler'),
    commentary: typeof raw.commentary === 'string' ? raw.commentary : '',
  };
}
