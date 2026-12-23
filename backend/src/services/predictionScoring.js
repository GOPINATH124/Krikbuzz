import { predictionStore } from './predictionStore.js';
import { scorePrediction } from '../utils/scoring.js';
import { wsHub } from '../ws/hub.js';

/**
 * Score all unscored predictions for a completed over and broadcast the updated leaderboard.
 */
export async function scoreOverAndBroadcast(matchId, innings, over, overRuns) {
  const pending = await predictionStore.getUnscoredForOver(matchId, innings, over);
  if (pending.length === 0) return [];

  await Promise.all(
    pending.map((pred) => {
      const points = scorePrediction(pred.bucket, overRuns);
      return predictionStore.markScored(pred._id, points);
    })
  );

  const leaderboard = await predictionStore.getLeaderboard(matchId);
  wsHub.publishLeaderboard(matchId, leaderboard);
  return leaderboard;
}
