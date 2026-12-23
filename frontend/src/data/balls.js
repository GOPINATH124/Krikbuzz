const BATTERS = ['A. Verma', 'R. Kapoor', 'S. Iyer', 'K. Nair', 'V. Patel'];
const BOWLERS = ['J. Archer', 'T. Boult', 'R. Khan', 'M. Siraj', 'A. Nortje'];

// Deterministic pattern so seed data is reproducible and includes wides, noballs, 4s, 6s, and wickets.
const PATTERN = [
  { runs: 1, extras: null, wicket: null, commentary: 'Tucked to mid-wicket for a single.' },
  { runs: 4, extras: null, wicket: null, commentary: 'Driven through cover for FOUR!' },
  { runs: 0, extras: { type: 'wide', runs: 1 }, wicket: null, commentary: 'Wide down the leg side.' },
  { runs: 0, extras: null, wicket: null, commentary: 'Good length, defended solidly.' },
  { runs: 6, extras: null, wicket: null, commentary: 'SIX! Launched over long-on!' },
  { runs: 2, extras: null, wicket: null, commentary: 'Punched into the gap for two.' },
  { runs: 1, extras: null, wicket: null, commentary: 'Quick single to point.' },
  { runs: 4, extras: { type: 'noball', runs: 1 }, wicket: null, commentary: 'No-ball! Smashed for FOUR off the free-hit setup.' },
  { runs: 0, extras: null, wicket: { kind: 'bowled', playerOut: 'A. Verma' }, commentary: 'OUT! Clean bowled!' },
  { runs: 0, extras: { type: 'legbye', runs: 1 }, wicket: null, commentary: 'Off the pads for a leg-bye.' },
];

/**
 * Generate `count` realistic balls with strictly increasing seq.
 * Wides and no-balls do NOT advance ballInOver (the same legal delivery number is bowled again).
 */
export function makeBalls(matchId = 'demo', count = 90, startSeq = 1, initialLegalCount = 0) {
  const balls = [];
  let legalCount = initialLegalCount;

  for (let i = 0; i < count; i += 1) {
    const seq = startSeq + i;
    const template = PATTERN[(seq - 1) % PATTERN.length];
    const isExtraIllegal = template.extras?.type === 'wide' || template.extras?.type === 'noball';

    const over = Math.floor(legalCount / 6);
    const ballInOver = (legalCount % 6) + 1;

    balls.push({
      type: 'ball',
      seq,
      matchId,
      innings: 1,
      over,
      ballInOver,
      runs: template.runs,
      extras: template.extras ? { ...template.extras } : null,
      wicket: template.wicket ? { ...template.wicket } : null,
      batter: BATTERS[seq % BATTERS.length],
      bowler: BOWLERS[over % BOWLERS.length],
      commentary: template.commentary,
    });

    if (!isExtraIllegal) {
      legalCount += 1;
    }
  }

  return balls;
}

// Fixed seed set of 90 balls for "demo" match.
export const DEMO_BALLS = makeBalls('demo', 90);
