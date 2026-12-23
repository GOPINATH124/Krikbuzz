export function Card({ children, className = '', ...props }) {
  return (
    <div className={`kb-card ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}
