export function LiveBadge({ label = 'LIVE' }) {
  return (
    <span className="live-badge">
      <span className="live-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
