export function Chip({
  children,
  pressed = false,
  disabled = false,
  onClick,
  className = '',
  ...props
}) {
  return (
    <button
      type="button"
      className={`kb-chip ${className}`.trim()}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
}
