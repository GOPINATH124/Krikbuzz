// Generates an original SVG shield from a short team code and color.
export function TeamCrest({ code = 'IND', name, color = '#1E3A8A', size = 40 }) {
  const label = (code || name || 'TM').slice(0, 3).toUpperCase();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      role="img"
      aria-label={`${name || label} shield crest`}
      style={{ flexShrink: 0 }}
    >
      <path
        d="M20 2 L36 8 V21 C36 31 29 38 20 42 C11 38 4 31 4 21 V8 Z"
        fill={color}
        stroke="#FF8A1F"
        strokeWidth="2"
      />
      <text
        x="20"
        y="25"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11.5"
        fontWeight="800"
        fontFamily="Barlow Condensed, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}
