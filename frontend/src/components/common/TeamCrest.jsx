// Original SVG team crest with initials (no external logos or photos).
const PALETTES = [
  ['#1E3A8A', '#FF8A1F'],
  ['#065F46', '#E5B53B'],
  ['#7C2D12', '#FDBA74'],
  ['#4C1D95', '#D9D4F7'],
];

function getInitials(name = 'TM') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return String(name).slice(0, 3).toUpperCase();
}

export function TeamCrest({ name, size = 36 }) {
  const initials = getInitials(name);
  const hash = initials.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const [bg, ring] = PALETTES[hash % PALETTES.length];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-label={`${name} crest`}
      style={{ flexShrink: 0 }}
    >
      <circle cx="20" cy="20" r="18" fill={bg} stroke={ring} strokeWidth="2.5" />
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12"
        fontWeight="700"
        fontFamily="Barlow Condensed, sans-serif"
      >
        {initials}
      </text>
    </svg>
  );
}
