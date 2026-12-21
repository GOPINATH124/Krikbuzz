import { store } from '../store/index.js';

export const VALID_BUCKETS = ['0-5', '6-10', '11+'];

/**
 * Map total runs scored in a completed over to its prediction bucket.
 */
export function getBucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

/**
 * Settle all pending predictions for a completed over.
 * Awards 10 points for an exact bucket match.
 */
export async function settleOverPredictions(matchId, innings, over, totalRunsInOver) {
  const actualBucket = getBucketForRuns(totalRunsInOver);
  const pending = await store.getUnsettledPredictions(matchId, innings, over);

  await Promise.all(
    pending.map((pred) => {
      const points = pred.bucket === actualBucket ? 10 : 0;
      return store.markPredictionSettled(pred._id, points);
    })
  );
}
