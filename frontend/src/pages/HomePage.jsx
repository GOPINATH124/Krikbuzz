import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card.jsx';
import { Chip } from '../components/common/Chip.jsx';
import { LiveBadge } from '../components/common/LiveBadge.jsx';
import { SectionHeader } from '../components/common/SectionHeader.jsx';
import { TeamCrest } from '../components/common/TeamCrest.jsx';

export function HomePage() {
  return (
    <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
      {/* Horizontal sport-chip row: only Cricket is active */}
      <div className="sport-chip-row" role="group" aria-label="Sports filter">
        <Chip pressed>Cricket</Chip>
        <Chip disabled>Football</Chip>
        <Chip disabled>Basketball</Chip>
        <Chip disabled>Tennis</Chip>
      </div>

      <section>
        <SectionHeader title="Featured Match" to="/live" />
        <Card style={{ display: 'grid', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <LiveBadge />
            <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>T20 International</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-3)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <TeamCrest code="IND" name="India" color="#1E3A8A" size={44} />
              <div>
                <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>India vs Australia</h1>
                <p className="muted" style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
                  Demo Match Centre
                </p>
              </div>
              <TeamCrest code="AUS" name="Australia" color="#065F46" size={44} />
            </div>

            <div
              className="tabular-score"
              style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--accent)' }}
            >
              0/0 <span style={{ fontSize: 'var(--text-lg)', color: 'var(--muted)' }}>(0.0)</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <Link to="/match/demo" className="kb-btn kb-btn-primary">Open Match Centre</Link>
            <Link to="/predictions" className="kb-btn">Predict Next Over</Link>
            <Link to="/ask" className="kb-btn">Ask the Match</Link>
          </div>
        </Card>
      </section>

      <section>
        <SectionHeader title="Upcoming Fixtures" to="/live" />
        <div style={{ display: 'grid', gap: 'var(--space-3)', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
          <div className="pastel-tile pastel-lime">
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, opacity: 0.7 }}>TOMORROW • 19:30 IST</div>
            <h3 style={{ margin: 'var(--space-1) 0', fontSize: 'var(--text-xl)' }}>ENG vs SA</h3>
            <div style={{ fontSize: 'var(--text-sm)' }}>Oval Cricket Ground</div>
          </div>
          <div className="pastel-tile pastel-lavender">
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, opacity: 0.7 }}>FRI • 14:00 IST</div>
            <h3 style={{ margin: 'var(--space-1) 0', fontSize: 'var(--text-xl)' }}>NZ vs PAK</h3>
            <div style={{ fontSize: 'var(--text-sm)' }}>Eden Park</div>
          </div>
          <div className="pastel-tile pastel-sky">
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, opacity: 0.7 }}>SAT • 19:30 IST</div>
            <h3 style={{ margin: 'var(--space-1) 0', fontSize: 'var(--text-xl)' }}>SL vs WI</h3>
            <div style={{ fontSize: 'var(--text-sm)' }}>R. Premadasa Stadium</div>
          </div>
        </div>
      </section>
    </div>
  );
}
