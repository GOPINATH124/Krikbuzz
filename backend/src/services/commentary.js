import { matchStore } from './matchStore.js';

/**
 * Fire-and-forget async commentary enrichment.
 * Never awaited on the live ball-emission path.
 */
export async function triggerAsyncCommentary(_matchId, ball) {
  if (!ball || ball.commentary) return;

  const fallback = ball.wicket
    ? `BIG WICKET! ${ball.wicket.playerOut} departs (${ball.wicket.kind}).`
    : ball.extras
      ? `Extra conceded (${ball.extras.type}) for ${ball.extras.runs} run(s).`
      : `${ball.bowler} to ${ball.batter}, ${ball.runs} run(s).`;

  await matchStore.updateBallCommentary(ball.matchId, ball.seq, fallback);
}
