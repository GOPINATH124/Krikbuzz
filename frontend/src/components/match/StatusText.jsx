import { requiredRate } from '../../utils/cricket.js';

export function StatusText({ match }) {
  if (!match) return null;

  let text = match.statusText;
  if (
    match.status === 'live' &&
    match.target !== null &&
    match.legalBallsLeft !== null &&
    match.legalBallsLeft > 0
  ) {
    const needed = Math.max(0, match.target - match.score.runs);
    const rrr = requiredRate(match.target, match.score.runs, match.legalBallsLeft);
    const battingCode = match.teams[match.battingTeamIndex]?.code || match.teams[0].code;
    text = `${battingCode} need ${needed} runs in ${match.legalBallsLeft} balls (RRR ${rrr})`;
  }

  const color =
    match.status === 'live'
      ? 'var(--success)'
      : match.status === 'completed'
        ? 'var(--gold)'
        : 'var(--muted)';

  return (
    <p style={{ margin: 0, fontSize: 'var(--text-sm)', color, fontWeight: 500 }}>
      {text}
    </p>
  );
}
