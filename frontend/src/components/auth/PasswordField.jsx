import { forwardRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export const PasswordField = forwardRef(function PasswordField(
  { id, label, error = '', value, onChange, onBlur, autoComplete, hint = '', ...props },
  ref
) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div style={{ display: 'grid', gap: '6px' }}>
      <label htmlFor={id} style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          ref={ref}
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          style={{
            width: '100%',
            minHeight: '44px',
            padding: '0.55rem 3rem 0.55rem 0.8rem',
            borderRadius: '12px',
            border: `1px solid ${error ? 'var(--live)' : 'var(--line)'}`,
            background: 'var(--bg)',
            color: 'var(--text)',
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
          }}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          style={{
            position: 'absolute',
            right: 4,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 38,
            height: 38,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            color: 'var(--muted)',
            cursor: 'pointer',
            borderRadius: '999px',
          }}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint ? (
        <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>
          {hint}
        </span>
      ) : null}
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
