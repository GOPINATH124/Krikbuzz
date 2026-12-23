import { Link } from 'react-router-dom';
import { TeamCrest } from '../components/common/TeamCrest.jsx';

export function HomePage() {
  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <section className="card" style={{ display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="live-pill">Live Match</span>
          <span className="muted" style={{ fontSize: '0.8rem' }}>T20 International</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <TeamCrest name="India" size={44} />
            <div>
              <h1 style={{ margin: 0, fontSize: '1.8rem' }}>India vs Australia</h1>
              <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>Demo Match Centre</p>
            </div>
            <TeamCrest name="Australia" size={44} />
          </div>

          <div className="score-value" style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--accent)' }}>
            0/0 <span style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>(0.0 ov)</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/match/demo" className="btn btn-primary">Open Match Centre</Link>
          <Link to="/predictions" className="btn">Predict Next Over</Link>
          <Link to="/ask" className="btn">Ask the Match</Link>
        </div>
      </section>

      <section style={{ display: 'grid', gap: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem' }}>Upcoming Fixtures</h2>
        <div className="grid-cards">
          <div className="pastel-tile pastel-lime">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.7 }}>TOMORROW • 19:30 IST</div>
            <h3 style={{ margin: '0.3rem 0', fontSize: '1.35rem' }}>England vs South Africa</h3>
            <div style={{ fontSize: '0.85rem' }}>Oval Cricket Ground</div>
          </div>
          <div className="pastel-tile pastel-lavender">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.7 }}>FRI • 14:00 IST</div>
            <h3 style={{ margin: '0.3rem 0', fontSize: '1.35rem' }}>New Zealand vs Pakistan</h3>
            <div style={{ fontSize: '0.85rem' }}>Eden Park</div>
          </div>
          <div className="pastel-tile pastel-sky">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.7 }}>SAT • 19:30 IST</div>
            <h3 style={{ margin: '0.3rem 0', fontSize: '1.35rem' }}>Sri Lanka vs West Indies</h3>
            <div style={{ fontSize: '0.85rem' }}>R. Premadasa Stadium</div>
          </div>
        </div>
      </section>
    </div>
  );
}
