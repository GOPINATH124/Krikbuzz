import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthCard } from '../components/auth/AuthCard.jsx';
import { FormError } from '../components/auth/FormError.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { TextField } from '../components/auth/TextField.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  passwordStrengthLabel,
  validateConfirm,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

export function SignupPage() {
  const { isAuthenticated, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  function runValidation() {
    const next = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setFieldErrors(next);
    if (next.name) {
      nameRef.current?.focus();
      return false;
    }
    if (next.email) {
      emailRef.current?.focus();
      return false;
    }
    if (next.password) {
      passwordRef.current?.focus();
      return false;
    }
    if (next.confirm) {
      confirmRef.current?.focus();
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
      // Signup always creates a fan on the server (no role selector in UI).
      await signup({ name: name.trim(), email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      if (err?.status === 409) {
        setFieldErrors((p) => ({ ...p, email: 'This email is already registered' }));
        emailRef.current?.focus();
      } else if (err?.status === 0) {
        setFormError('Cannot reach the server, check your connection');
      } else {
        setFormError(err?.message || 'Could not create account.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Create account" subtitle="Join the live match centre as a fan.">
      <FormError message={formError} />

      <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 'var(--space-3)' }}>
        <TextField
          ref={nameRef}
          id="signup-name"
          label="Name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setFieldErrors((p) => ({ ...p, name: validateName(name) }))}
          error={fieldErrors.name}
        />

        <TextField
          ref={emailRef}
          id="signup-email"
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
          id="signup-password"
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setFieldErrors((p) => ({ ...p, password: validatePassword(password) }))}
          hint={passwordStrengthLabel(password)}
          error={fieldErrors.password}
        />

        <PasswordField
          ref={confirmRef}
          id="signup-confirm"
          label="Confirm password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onBlur={() => setFieldErrors((p) => ({ ...p, confirm: validateConfirm(password, confirm) }))}
          error={fieldErrors.confirm}
        />

        <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
          Sign up
        </Button>
      </form>

      <p className="muted" style={{ margin: 0, textAlign: 'center', fontSize: 'var(--text-sm)' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
