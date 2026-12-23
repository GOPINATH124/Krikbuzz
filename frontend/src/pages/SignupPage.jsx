import { Link } from 'react-router-dom';

export function SignupPage() {
  return (
    <section className="card" style={{ maxWidth: 420, margin: '0 auto' }}>
      <h1 style={{ marginTop: 0 }}>Sign Up</h1>
      <p className="muted">Create a fan account (Phase C).</p>
      <Link to="/login" className="btn">Already have an account? Login</Link>
    </section>
  );
}
