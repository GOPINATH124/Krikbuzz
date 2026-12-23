import { useParams } from 'react-router-dom';

export function MatchCentrePage() {
  const { id } = useParams();
  return (
    <section className="card">
      <h1 style={{ marginTop: 0 }}>Match Centre: {id}</h1>
      <p className="muted">Live, Scorecard, Commentary, Overs, and Stats tabs will be wired in Phase C.</p>
    </section>
  );
}
