import { Link } from 'react-router-dom';

export function LoginPage() {
  return (
    <section className="card" style={{ maxWidth: 420, margin: '0 auto' }}>
      <h1 style={{ marginTop: 0 }}>Login</h1>
      <p className="muted">Sign in form will be wired in Phase C.</p>
      <Link to="/signup" className="btn">Need an account? Sign up</Link>
    </section>
  );
}
