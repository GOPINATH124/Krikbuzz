import { env } from '../config/env.js';

function buildMatchPrompt(match, recentBalls, question) {
  const ballLines = recentBalls
    .map(
      (b) =>
        `Innings ${b.innings}, ${b.over}.${b.ballInOver}: ${b.bowler} to ${b.batsman}, ${b.runs} run(s)${b.isWicket ? ' (WICKET)' : ''} - ${b.commentary}`
    )
    .join('\n');

  return [
    `Match: ${match.title} (${match.teams.home} vs ${match.teams.away})`,
    `Status: ${match.status}, Innings: ${match.currentInnings}, Batting: ${match.battingTeam}`,
    `Score: ${match.runs}/${match.wickets} in ${match.overs}.${match.ballsInCurrentOver} overs`,
    match.target ? `Target: ${match.target}` : null,
    'Recent balls:',
    ballLines || 'No balls bowled yet.',
    '',
    `User question: ${question}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function callGroq(prompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.groqApiKey}`,
    },
    body: JSON.stringify({
      model: env.groqModel,
      messages: [
        {
          role: 'system',
          content:
            'You are Krikbuzz Live, a concise cricket match analyst. Answer strictly using the provided match state and recent balls.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 250,
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq API error: ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || 'No answer generated.';
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `You are Krikbuzz Live, a concise cricket match analyst. Answer strictly using the provided match state.\n\n${prompt}`,
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API error: ${res.status}`);
  }
  const data = await res.json();
  return (
    data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'No answer generated.'
  );
}

/**
 * Answer a user's question about a match using Groq, Gemini, or a deterministic
 * fallback summary when no LLM API key is configured.
 */
export async function answerMatchQuestion(match, recentBalls, question) {
  const prompt = buildMatchPrompt(match, recentBalls, question);

  if (env.groqApiKey) {
    return callGroq(prompt);
  }
  if (env.geminiApiKey) {
    return callGemini(prompt);
  }

  // Deterministic fallback when no LLM key is present (e.g., offline tests).
  const lastBall = recentBalls[recentBalls.length - 1];
  const lastNote = lastBall
    ? `Latest ball (${lastBall.over}.${lastBall.ballInOver}): ${lastBall.commentary}`
    : 'Play has just begun.';
  return `${match.battingTeam} are ${match.runs}/${match.wickets} after ${match.overs}.${match.ballsInCurrentOver} overs in ${match.title}. ${lastNote}`;
}
