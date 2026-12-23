import { generateText } from './llm.js';
import { areNumbersGrounded, computeMatchFacts } from './matchFacts.js';
import { matchStore } from './matchStore.js';
import { wsHub } from '../ws/hub.js';

function buildDeterministicHighlights(facts) {
  const bestBowler = [...facts.bowlerFigures].sort(
    (a, b) => b.wickets - a.wickets || a.runs - b.runs
  )[0];

  const h1 = `Innings ${facts.innings} closed at ${facts.currentScore} with a run rate of ${facts.runRate}.`;
  const h2 = facts.topScorer
    ? `Top scorer was ${facts.topScorer.batter} with ${facts.topScorer.runs} runs (${facts.fours} fours, ${facts.sixes} sixes).`
    : `Boundary count: ${facts.fours} fours and ${facts.sixes} sixes.`;
  const h3 = bestBowler
    ? `Best bowling figures: ${bestBowler.bowler} with ${bestBowler.wickets}/${bestBowler.runs} in ${bestBowler.overs} overs.`
    : `Total wickets fallen: ${facts.wickets}.`;

  return [h1, h2, h3];
}

/**
 * Generate an innings summary with exactly 3 highlights from computed stats,
 * persist it on the Match document, and broadcast over WebSocket.
 */
export async function generateAndBroadcastInningsSummary(match, innings, inningsBalls) {
  const facts = computeMatchFacts({ ...match, currentInnings: innings }, inningsBalls);
  let highlights = null;

  try {
    const raw = await generateText({
      systemPrompt:
        'Generate a JSON array of EXACTLY 3 concise cricket innings highlights using ONLY the provided stats. Never invent numbers.',
      userPrompt: JSON.stringify(facts),
      timeoutMs: 4000,
      retries: 1,
    });
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.length === 3 &&
      parsed.every((h) => typeof h === 'string' && h.trim().length > 0 && areNumbersGrounded(h, facts))
    ) {
      highlights = parsed.map((h) => h.trim());
    }
  } catch {
    // Fallback to deterministic 3 highlights if LLM fails or is unconfigured.
  }

  if (!highlights) {
    highlights = buildDeterministicHighlights(facts);
  }

  const summary = {
    innings,
    totalRuns: facts.runs,
    wickets: facts.wickets,
    overs: facts.overs,
    runRate: facts.runRate,
    highlights,
    createdAt: new Date().toISOString(),
  };

  await matchStore.saveInningsSummary(match._id, summary);
  wsHub.publishInningsSummary(match._id, summary);
  return summary;
}
