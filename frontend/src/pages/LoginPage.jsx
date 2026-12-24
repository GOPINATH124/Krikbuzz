import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { USE_MOCK } from '../config/env.js';
import { AuthCard } from '../components/auth/AuthCard.jsx';
import { FormError } from '../components/auth/FormError.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { TextField } from '../components/auth/TextField.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail, validatePassword } from '../utils/validators.js';

export function LoginPage() {
  const { isAuthenticated, login, loginDemoFan, loginDemoAdmin, notice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  function runValidation() {
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    setFieldErrors({ email: emailErr, password: passwordErr });
    if (emailErr) {
      emailRef.current?.focus();
      return false;
    }
    if (passwordErr) {
      passwordRef.current?.focus();
      return false;
    }
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!runValidation()) return;

    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      if (err?.status === 401) {
        setFormError('Incorrect email or password');
      } else if (err?.status === 0) {
        setFormError('Cannot reach the server, check your connection');
      } else if (err?.status === 429) {
        setFormError(`Too many attempts, try again in ${err.retryAfter || 30}s`);
      } else {
        setFormError(err?.message || 'Could not log in.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo(fn) {
    setFormError('');
    setLoading(true);
    try {
      await fn();
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(err?.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to predict overs and join fan chat.">
      {notice ? (
        <div
          role="status"
          style={{
            padding: 'var(--space-2) var(--space-3)',
            borderRadius: '10px',
            background: 'rgba(229,181,59,0.16)',
            color: 'var(--gold)',
            fontSize: 'var(--text-sm)',
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      ) : null}

      <FormError message={formError} />

      <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 'var(--space-3)' }}>
        <TextField
          ref={emailRef}
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setFieldErrors((p) => ({ ...p, email: validateEmail(email) }))}
          error={fieldErrors.email}
        />

        <PasswordField
          ref={passwordRef}
          id="login-password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setFieldErrors((p) => ({ ...p, password: validatePassword(password) }))}
          error={fieldErrors.password}
        />

        <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
          Log in
        </Button>
      </form>

      {import.meta.env.DEV && USE_MOCK ? (
        <div style={{ display: 'grid', gap: 'var(--space-2)', borderTop: '1px solid var(--line)', paddingTop: 'var(--space-3)' }}>
          <span className="muted" style={{ fontSize: 'var(--text-xs)', textAlign: 'center' }}>
            Demo-only mock logins
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
            <Button disabled={loading} onClick={() => handleDemo(loginDemoFan)}>
              Use demo fan
            </Button>
            <Button disabled={loading} onClick={() => handleDemo(loginDemoAdmin)}>
              Use demo admin
            </Button>
          </div>
        </div>
      ) : null}

      <p className="muted" style={{ margin: 0, textAlign: 'center', fontSize: 'var(--text-sm)' }}>
        New to Krikbuzz Live?{' '}
        <Link to="/signup" style={{ color: 'var(--accent)', fontWeight: 600 }}>
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
