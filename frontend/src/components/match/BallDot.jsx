export function getBallLabelAndClass(ball) {
  if (typeof ball === 'string') {
    if (ball === 'W') return { label: 'W', cls: 'ball-dot-w' };
    if (ball === '4') return { label: '4', cls: 'ball-dot-4' };
    if (ball === '6') return { label: '6', cls: 'ball-dot-6' };
    if (ball === 'Wd' || ball === 'Nb') return { label: ball, cls: 'ball-dot-extra' };
    if (ball === '0') return { label: '0', cls: 'ball-dot-0' };
    return { label: ball, cls: 'ball-dot-run' };
  }

  if (ball?.wicket) return { label: 'W', cls: 'ball-dot-w' };
  const extraType = ball?.extras?.type?.toLowerCase();
  if (extraType === 'wide') return { label: 'Wd', cls: 'ball-dot-extra' };
  if (extraType === 'noball' || extraType === 'no-ball') return { label: 'Nb', cls: 'ball-dot-extra' };
  if (ball?.runs === 4) return { label: '4', cls: 'ball-dot-4' };
  if (ball?.runs === 6) return { label: '6', cls: 'ball-dot-6' };
  if ((ball?.runs || 0) === 0) return { label: '0', cls: 'ball-dot-0' };
  return { label: String(ball.runs), cls: 'ball-dot-run' };
}

export function BallDot({ ball }) {
  const { label, cls } = getBallLabelAndClass(ball);
  return (
    <span className={`ball-dot ${cls}`} aria-label={`ball ${label}`}>
      {label}
    </span>
  );
}
