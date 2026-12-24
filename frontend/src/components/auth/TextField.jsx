import { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

export const TextField = forwardRef(function TextField(
  { id, label, type = 'text', error = '', value, onChange, onBlur, autoComplete, placeholder, ...props },
  ref
) {
  const errorId = `${id}-error`;
  return (
    <div style={{ display: 'grid', gap: '6px' }}>
      <label htmlFor={id} style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        style={{
          width: '100%',
          minHeight: '44px',
          padding: '0.55rem 0.8rem',
          borderRadius: '12px',
          border: `1px solid ${error ? 'var(--live)' : 'var(--line)'}`,
          background: 'var(--bg)',
          color: 'var(--text)',
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-base)',
        }}
        {...props}
      />
      {error ? (
        <span
          id={errorId}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            color: 'var(--live)',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
          }}
        >
          <AlertCircle size={13} aria-hidden="true" />
          {error}
        </span>
      ) : null}
    </div>
  );
});
