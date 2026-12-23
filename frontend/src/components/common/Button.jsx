export function Button({
  children,
  variant = 'default',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  const variantClass =
    variant === 'primary'
      ? 'kb-btn-primary'
      : variant === 'ghost'
        ? 'kb-btn-ghost'
        : variant === 'icon'
          ? 'kb-btn-icon'
          : '';

  return (
    <button
      type={type}
      className={`kb-btn ${variantClass} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  );
}
