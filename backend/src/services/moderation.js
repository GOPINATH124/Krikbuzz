import { env } from '../config/env.js';

const BLOCKLIST = [
  'idiot',
  'stupid',
  'moron',
  'dumbass',
  'bastard',
  'abuse',
  'hate',
  'kill',
  'trash',
];

const BLOCKLIST_REGEX = new RegExp(`\\b(${BLOCKLIST.join('|')})\\b`, 'i');

export function sanitizeChatText(raw, maxLength = 300) {
  return String(raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

async function callLlmModeration(text) {
  const prompt = `Classify this live sports chat message for abuse, hate speech, harassment, or profanity. Respond ONLY with valid JSON: {"allowed": boolean, "reason": string}.\nMessage: ${JSON.stringify(text)}`;

  if (env.llmProvider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.llmApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(raw);
  }

  // Default: Groq OpenAI-compatible JSON mode
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.llmApiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are a strict chat moderator. Return JSON only.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0,
      max_tokens: 100,
    }),
  });
  if (!res.ok) throw new Error(`Groq error: ${res.status}`);
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content || '';
  return JSON.parse(raw);
}

/**
 * Moderate chat text: fast local blocklist first pass, then LLM JSON check if
 * configured, falling back to the local blocklist if the LLM fails.
 */
export async function moderateMessage(text) {
  if (BLOCKLIST_REGEX.test(text)) {
    return { allowed: false, reason: 'Message violates community guidelines' };
  }

  if (!env.llmApiKey) {
    return { allowed: true, reason: 'ok' };
  }

  try {
    const result = await callLlmModeration(text);
    if (typeof result?.allowed === 'boolean') {
      return {
        allowed: result.allowed,
        reason: typeof result.reason === 'string' ? result.reason : 'Moderated',
      };
    }
  } catch (err) {
    console.warn('[moderation] LLM failed, using local blocklist fallback:', err.message);
  }

  return { allowed: true, reason: 'ok' };
}
