import { matchStore } from './matchStore.js';
import { generateText } from './llm.js';
import { wsHub } from '../ws/hub.js';

export function buildTemplateCommentary(ball) {
  if (ball.wicket) {
    return `OUT! ${ball.bowler} dismisses ${ball.wicket.playerOut} (${ball.wicket.kind}).`;
  }
  if (ball.extras) {
    return `${ball.bowler} bowls a ${ball.extras.type} for ${ball.extras.runs} extra run(s) to ${ball.batter}.`;
  }
  if (ball.runs === 6) {
    return `SIX! ${ball.batter} launches ${ball.bowler} into the stands!`;
  }
  if (ball.runs === 4) {
    return `FOUR! ${ball.batter} cracks ${ball.bowler} to the boundary.`;
  }
  if (ball.runs === 0) {
    return `Dot ball from ${ball.bowler}, defended solidly by ${ball.batter}.`;
  }
  return `${ball.bowler} to ${ball.batter}, ${ball.runs} run(s) taken.`;
}

/**
 * Fire-and-forget async commentary generator.
 * Uses ONLY the ball's fields, falls back to a template if the LLM fails/times out,
 * saves on the ball, and broadcasts {"type":"commentary","seq":n,"text":...}.
 */
export async function triggerAsyncCommentary(matchId, ball, options = {}) {
  if (!ball) return null;

  const ballContext = {
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extras: ball.extras ?? null,
    wicket: ball.wicket ?? null,
  };

  let line;
  try {
    const raw = await generateText({
      systemPrompt:
        'Write exactly ONE crisp cricket commentary sentence using ONLY the provided ball JSON. No preamble.',
      userPrompt: JSON.stringify(ballContext),
      timeoutMs: options.timeoutMs ?? 3000,
      retries: 1,
      fetchImpl: options.fetchImpl,
    });
    line = raw.split(/\r?\n/)[0].trim();
  } catch {
    line = buildTemplateCommentary(ball);
  }

  if (!line) {
    line = buildTemplateCommentary(ball);
  }

  await matchStore.updateBallCommentary(ball.matchId, ball.seq, line);
  wsHub.publishCommentary(matchId, ball.seq, line);
  return line;
}
