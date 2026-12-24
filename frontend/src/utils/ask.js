export const MAX_QUESTION_LENGTH = 200;

export const EXAMPLE_QUESTIONS = [
  'Who is the top scorer?',
  'How many sixes so far?',
  'What is the current run rate?',
  'Who has taken the most wickets?',
  'How many runs in the last over?',
];

export function isLikelyEmpty(question = '') {
  const trimmed = String(question).trim();
  return trimmed.length === 0 || trimmed.length > MAX_QUESTION_LENGTH;
}
