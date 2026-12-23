import { Link } from 'react-router-dom';

export function LiveMatchesPage() {
  return (
    <section className="card">
      <h1 style={{ marginTop: 0 }}>Live Matches</h1>
      <p className="muted">Match feed will load here in Phase B/C.</p>
      <Link to="/match/demo" className="btn btn-primary">Go to Demo Match</Link>
    </section>
  );
}
