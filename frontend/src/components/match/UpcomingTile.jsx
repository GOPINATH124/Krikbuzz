import { Link } from 'react-router-dom';
import { TeamCrest } from '../common/TeamCrest.jsx';

const TONE_CLASSES = ['pastel-lime', 'pastel-lavender', 'pastel-sky'];

function formatLocalStart(startTime) {
  if (!startTime) return 'Time TBD';
  const date = new Date(startTime);
  if (Number.isNaN(date.getTime())) return 'Time TBD';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function UpcomingTile({ match, index = 0 }) {
  if (!match) return null;
  const [home, away] = match.teams;
  const toneClass = TONE_CLASSES[index % TONE_CLASSES.length];
  const localTime = formatLocalStart(match.startTime);

  return (
    <Link
      to={`/match/${encodeURIComponent(match.id)}`}
      className="match-link-card"
      aria-label={`${home.name} versus ${away.name}, upcoming, ${localTime}`}
    >
      <div className={`pastel-tile ${toneClass}`} style={{ display: 'grid', gap: 'var(--space-2)', height: '100%' }}>
        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, opacity: 0.78 }}>
          {match.format} • {localTime}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <TeamCrest code={home.code} name={home.name} color={home.crestColor} size={32} />
            <span className="font-display" style={{ fontSize: 'var(--text-xl)', fontWeight: 800 }}>
              {home.code}
            </span>
          </div>
          <span className="font-display" style={{ fontSize: 'var(--text-sm)', fontWeight: 800, opacity: 0.65 }}>
            VS
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span className="font-display" style={{ fontSize: 'var(--text-xl)', fontWeight: 800 }}>
              {away.code}
            </span>
            <TeamCrest code={away.code} name={away.name} color={away.crestColor} size={32} />
          </div>
        </div>

        <div style={{ fontSize: 'var(--text-xs)', opacity: 0.85 }}>{match.venue}</div>
      </div>
    </Link>
  );
}
