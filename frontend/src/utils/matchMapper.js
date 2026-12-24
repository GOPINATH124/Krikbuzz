const DEFAULT_COLORS = ['#1E3A8A', '#065F46', '#7C2D12', '#4C1D95'];

function formatStartDate(startTime) {
  if (!startTime) return 'TBD';
  const date = new Date(startTime);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function normalizeTeam(team, fallbackCode, fallbackIndex) {
  if (!team || typeof team === 'string') {
    const name = typeof team === 'string' && team.trim() ? team.trim() : fallbackCode;
    return {
      code: name.slice(0, 3).toUpperCase(),
      name,
      crestColor: DEFAULT_COLORS[fallbackIndex % DEFAULT_COLORS.length],
    };
  }
  const name = team.name || team.code || fallbackCode;
  return {
    code: (team.code || name).slice(0, 3).toUpperCase(),
    name,
    crestColor: team.crestColor || team.color || DEFAULT_COLORS[fallbackIndex % DEFAULT_COLORS.length],
  };
}

function formatRunRate(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return '0.00';
  return num.toFixed(2);
}

/**
 * Normalize an API match object into a consistent UI shape with safe defaults.
 */
export function mapMatch(apiMatch = {}) {
  const id = String(apiMatch.id || apiMatch._id || 'unknown');
  const status = ['live', 'upcoming', 'completed'].includes(apiMatch.status)
    ? apiMatch.status
    : 'upcoming';

  const rawTeams = Array.isArray(apiMatch.teams)
    ? apiMatch.teams
    : [apiMatch.teams?.home, apiMatch.teams?.away];

  const teams = [
    normalizeTeam(rawTeams[0], 'TM1', 0),
    normalizeTeam(rawTeams[1], 'TM2', 1),
  ];

  const sb = apiMatch.scoreboard || apiMatch.score || {};
  const runs = Number.isFinite(Number(sb.runs)) ? Number(sb.runs) : 0;
  const wickets = Number.isFinite(Number(sb.wickets)) ? Number(sb.wickets) : 0;
  const overs = typeof sb.overs === 'string' && sb.overs ? sb.overs : '0.0';
  const runRate = formatRunRate(sb.runRate);

  const startTime = apiMatch.startTime || null;
  let statusText = apiMatch.statusText || apiMatch.resultText || '';
  if (!statusText) {
    if (status === 'live') statusText = 'Live';
    else if (status === 'upcoming') statusText = `Starts ${formatStartDate(startTime)}`;
    else statusText = 'Match completed';
  }

  return {
    id,
    status,
    title: apiMatch.title || `${teams[0].name} vs ${teams[1].name}`,
    venue: apiMatch.venue || 'Venue TBD',
    startTime,
    format: apiMatch.format || 'T20',
    teams,
    score: { runs, wickets, overs, runRate },
    battingTeamIndex: Number.isInteger(apiMatch.battingTeamIndex) ? apiMatch.battingTeamIndex : 0,
    statusText,
    target: Number.isFinite(Number(apiMatch.target)) ? Number(apiMatch.target) : null,
    legalBallsLeft: Number.isFinite(Number(apiMatch.legalBallsLeft))
      ? Number(apiMatch.legalBallsLeft)
      : null,
  };
}

function toTimestamp(value) {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Group normalized matches into { live, upcoming, completed } with deterministic sorting.
 */
export function groupMatches(list = []) {
  const live = [];
  const upcoming = [];
  const completed = [];

  for (const match of list) {
    if (match.status === 'live') live.push(match);
    else if (match.status === 'completed') completed.push(match);
    else upcoming.push(match);
  }

  // Live: most recent first; Upcoming: soonest first; Completed: most recent first.
  live.sort((a, b) => toTimestamp(b.startTime) - toTimestamp(a.startTime));
  upcoming.sort((a, b) => toTimestamp(a.startTime) - toTimestamp(b.startTime));
  completed.sort((a, b) => toTimestamp(b.startTime) - toTimestamp(a.startTime));

  return { live, upcoming, completed };
}
