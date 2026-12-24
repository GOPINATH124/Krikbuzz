import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { Chip } from '../components/common/Chip.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { Tabs } from '../components/common/Tabs.jsx';
import { BallDot } from '../components/match/BallDot.jsx';
import { CommentaryFeed } from '../components/match/CommentaryFeed.jsx';
import { MatchHeader } from '../components/match/MatchHeader.jsx';
import { useMatchCentre } from '../hooks/useMatchCentre.js';
import { legalBallCount, totalRuns } from '../utils/cricket.js';

function RunRateChart({ points = [] }) {
  if (points.length === 0) {
    return <p className="muted" style={{ margin: 0 }}>No over data yet.</p>;
  }

  const maxRr = Math.max(6, ...points.map((p) => p.runRate));
  const width = 320;
  const height = 130;
  const stepX = points.length > 1 ? width / (points.length - 1) : width;

  const polyline = points
    .map((p, idx) => {
      const x = idx * stepX;
      const y = height - 16 - (p.runRate / maxRr) * (height - 28);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Cumulative run rate by over chart"
      >
        <line x1="0" y1={height - 16} x2={width} y2={height - 16} stroke="var(--line)" strokeWidth="1" />
        <polyline
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          points={polyline}
        />
        {points.map((p, idx) => {
          const x = idx * stepX;
          const y = height - 16 - (p.runRate / maxRr) * (height - 28);
          return <circle key={p.over} cx={x} cy={y} r="3" fill="var(--accent)" />;
        })}
      </svg>
      <p className="sr-only">
        {points.map((p) => `Over ${p.over}: run rate ${p.runRate}`).join('. ')}
      </p>
    </div>
  );
}

export function MatchCentrePage() {
  const { id = 'demo' } = useParams();
  const [, setSearchParams] = useSearchParams();
  const centre = useMatchCentre(id);

  if (centre.loading) {
    return (
      <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <Card><Skeleton height={110} /></Card>
        <Card><Skeleton height={44} width="70%" /></Card>
        <Card><Skeleton height={180} /></Card>
      </div>
    );
  }

  if (centre.error) {
    return (
      <ErrorState
        message={
          centre.error.status === 0
            ? 'Cannot reach the server'
            : centre.error.message || 'Unable to load match.'
        }
        onRetry={centre.reload}
      />
    );
  }

  if (centre.notFound || !centre.match) {
    return (
      <EmptyState
        title="Match not found"
        description={`No match with id "${id}" exists.`}
        action={
          <Link to="/live" className="kb-btn kb-btn-primary">
            Back to Live Matches
          </Link>
        }
      />
    );
  }

  const latest3 = [...centre.balls].slice(-3).reverse();

  // Build recent 10 overs for the Overs tab
  const byOver = new Map();
  for (const ball of centre.balls) {
    const arr = byOver.get(ball.over) || [];
    arr.push(ball);
    byOver.set(ball.over, arr);
  }
  const overRows = [...byOver.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 10)
    .map(([overNum, overBalls]) => {
      const legal = legalBallCount(overBalls);
      return {
        overNum,
        balls: overBalls,
        runs: totalRuns(overBalls),
        hasWicket: overBalls.some((b) => Boolean(b.wicket)),
        inProgress: legal < 6,
        legal,
      };
    });

  const liveContent = (
    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
      {centre.balls.length === 0 ? (
        <EmptyState
          title="Waiting for the first ball"
          description="Live ball-by-ball updates will appear automatically."
        />
      ) : (
        <>
          <div className="live-cards-2col" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <Card>
              <h3 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-lg)' }}>
                Current Batters
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                <thead>
                  <tr className="muted">
                    <th style={{ textAlign: 'left', paddingBottom: 6 }}>Batter</th>
                    <th style={{ textAlign: 'right', paddingBottom: 6 }}>R</th>
                    <th style={{ textAlign: 'right', paddingBottom: 6 }}>B</th>
                    <th style={{ textAlign: 'right', paddingBottom: 6 }}>4s</th>
                    <th style={{ textAlign: 'right', paddingBottom: 6 }}>6s</th>
                    <th style={{ textAlign: 'right', paddingBottom: 6 }}>SR</th>
                  </tr>
                </thead>
                <tbody className="tabular-score">
                  {centre.currentBatters.map((b) => (
                    <tr key={b.name}>
                      <td style={{ padding: '4px 0', fontWeight: b.onStrike ? 700 : 400 }}>
                        {b.name}{b.onStrike ? ' *' : ''}
                      </td>
                      <td style={{ textAlign: 'right' }}>{b.runs}</td>
                      <td style={{ textAlign: 'right' }}>{b.ballsFaced}</td>
                      <td style={{ textAlign: 'right' }}>{b.fours}</td>
                      <td style={{ textAlign: 'right' }}>{b.sixes}</td>
                      <td style={{ textAlign: 'right' }}>{b.strikeRate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted" style={{ margin: 'var(--space-2) 0 0', fontSize: 'var(--text-xs)' }}>
                Partnership {centre.partnership.runs} ({centre.partnership.balls})
              </p>
            </Card>

            <Card>
              <h3 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-lg)' }}>
                Current Bowler
              </h3>
              {centre.currentBowler ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                  <thead>
                    <tr className="muted">
                      <th style={{ textAlign: 'left', paddingBottom: 6 }}>Bowler</th>
                      <th style={{ textAlign: 'right', paddingBottom: 6 }}>O</th>
                      <th style={{ textAlign: 'right', paddingBottom: 6 }}>M</th>
                      <th style={{ textAlign: 'right', paddingBottom: 6 }}>R</th>
                      <th style={{ textAlign: 'right', paddingBottom: 6 }}>W</th>
                      <th style={{ textAlign: 'right', paddingBottom: 6 }}>Econ</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-score">
                    <tr>
                      <td style={{ padding: '4px 0', fontWeight: 700 }}>{centre.currentBowler.name}</td>
                      <td style={{ textAlign: 'right' }}>{centre.currentBowler.overs}</td>
                      <td style={{ textAlign: 'right' }}>{centre.currentBowler.maidens}</td>
                      <td style={{ textAlign: 'right' }}>{centre.currentBowler.runs}</td>
                      <td style={{ textAlign: 'right' }}>{centre.currentBowler.wickets}</td>
                      <td style={{ textAlign: 'right' }}>{centre.currentBowler.economy}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <p className="muted" style={{ margin: 0 }}>No bowler data yet.</p>
              )}
            </Card>
          </div>

          <Card>
            <h3 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-lg)' }}>This Over</h3>
            <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
              {centre.recentOvers.map((tokens, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: 'var(--text-xs)', minWidth: 56 }}>
                    {idx === centre.recentOvers.length - 1 ? 'Current' : 'Prev'}
                  </span>
                  {tokens.map((tok, i) => (
                    <BallDot key={i} ball={tok} />
                  ))}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
              <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Latest Commentary</h3>
              <button
                type="button"
                className="kb-btn kb-btn-ghost"
                style={{ color: 'var(--accent)', padding: '0 0.5rem' }}
                onClick={() => setSearchParams({ tab: 'commentary' })}
              >
                See all commentary
              </button>
            </div>
            <CommentaryFeed balls={latest3} pageSize={3} />
          </Card>
        </>
      )}
    </div>
  );

  const scorecardContent = (
    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <div role="group" aria-label="Innings switcher" style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <Chip pressed={centre.selectedInnings === 1} onClick={() => centre.setSelectedInnings(1)}>
          1st Innings
        </Chip>
        <Chip pressed={centre.selectedInnings === 2} onClick={() => centre.setSelectedInnings(2)}>
          2nd Innings
        </Chip>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="scorecard-table">
          <caption className="sr-only">Batting Scorecard Innings {centre.selectedInnings}</caption>
          <thead>
            <tr>
              <th scope="col">Batter</th>
              <th scope="col">R</th>
              <th scope="col">B</th>
              <th scope="col">4s</th>
              <th scope="col">6s</th>
              <th scope="col">SR</th>
            </tr>
          </thead>
          <tbody className="tabular-score">
            {centre.scorecard.batters.map((b) => (
              <tr key={b.name}>
                <th scope="row">
                  <div style={{ fontWeight: 700 }}>{b.name}</div>
                  <div style={{ fontSize: '0.75rem', color: '#52525b', fontWeight: 400 }}>{b.dismissal}</div>
                </th>
                <td>{b.runs}</td>
                <td>{b.balls}</td>
                <td>{b.fours}</td>
                <td>{b.sixes}</td>
                <td>{b.strikeRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Card style={{ display: 'grid', gap: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>
        <div>
          <strong>Extras:</strong> {centre.scorecard.extras.total}{' '}
          <span className="muted">
            (wd {centre.scorecard.extras.wides}, nb {centre.scorecard.extras.noballs}, b {centre.scorecard.extras.byes}, lb {centre.scorecard.extras.legbyes})
          </span>
        </div>
        <div>
          <strong>Total:</strong> {centre.scorecard.total.runs}/{centre.scorecard.total.wickets} ({centre.scorecard.total.overs} ov)
        </div>
        {centre.scorecard.fallOfWickets.length > 0 ? (
          <div>
            <strong>Fall of wickets:</strong>{' '}
            <span className="muted">
              {centre.scorecard.fallOfWickets
                .map((f) => `${f.wicketNo}-${f.score} (${f.batter}, ${f.over})`)
                .join(', ')}
            </span>
          </div>
        ) : null}
      </Card>

      <div style={{ overflowX: 'auto' }}>
        <table className="scorecard-table">
          <caption className="sr-only">Bowling Figures Innings {centre.selectedInnings}</caption>
          <thead>
            <tr>
              <th scope="col">Bowler</th>
              <th scope="col">O</th>
              <th scope="col">M</th>
              <th scope="col">R</th>
              <th scope="col">W</th>
              <th scope="col">Econ</th>
            </tr>
          </thead>
          <tbody className="tabular-score">
            {centre.bowling.map((bw) => (
              <tr key={bw.name}>
                <th scope="row">{bw.name}</th>
                <td>{bw.overs}</td>
                <td>{bw.maidens}</td>
                <td>{bw.runs}</td>
                <td>{bw.wickets}</td>
                <td>{bw.economy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const commentaryContent = (
    <Card>
      {centre.balls.length === 0 ? (
        <EmptyState title="Waiting for the first ball" description="Commentary will start once play begins." />
      ) : (
        <CommentaryFeed balls={centre.balls} pageSize={60} />
      )}
    </Card>
  );

  const oversContent = (
    <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
      {overRows.length === 0 ? (
        <EmptyState title="No overs bowled yet" />
      ) : (
        overRows.map((row) => (
          <Card
            key={row.overNum}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-3)',
              flexWrap: 'wrap',
              borderColor: row.hasWicket ? 'rgba(229,56,59,0.5)' : 'var(--line)',
            }}
          >
            <div>
              <strong className="font-display" style={{ fontSize: 'var(--text-lg)' }}>
                Over {row.overNum + 1}
              </strong>
              {row.inProgress ? (
                <span className="muted" style={{ fontSize: 'var(--text-xs)', marginLeft: 8 }}>
                  In progress ({row.legal}/6)
                </span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap' }}>
              {row.balls.map((b) => (
                <BallDot key={b.seq} ball={b} />
              ))}
            </div>
            <strong className="tabular-score" style={{ color: 'var(--accent)' }}>
              {row.runs} runs
            </strong>
          </Card>
        ))
      )}
    </div>
  );

  const statsContent = (
    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <div className="live-cards-2col" style={{ display: 'grid', gap: 'var(--space-3)' }}>
        <Card>
          <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>TOP SCORER</div>
          <div className="font-display" style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            {centre.stats.topScorer
              ? `${centre.stats.topScorer.name} — ${centre.stats.topScorer.runs}`
              : '—'}
          </div>
        </Card>
        <Card>
          <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>BEST BOWLER</div>
          <div className="font-display" style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            {centre.stats.bestBowler
              ? `${centre.stats.bestBowler.name} — ${centre.stats.bestBowler.wickets}/${centre.stats.bestBowler.runsConceded}`
              : '—'}
          </div>
        </Card>
        <Card>
          <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>PARTNERSHIP</div>
          <div className="font-display" style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            {centre.partnership.runs} ({centre.partnership.balls})
          </div>
        </Card>
        <Card>
          <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>BOUNDARIES</div>
          <div className="font-display" style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            {centre.stats.boundaries.fours} fours • {centre.stats.boundaries.sixes} sixes
          </div>
        </Card>
      </div>

      <Card>
        <h3 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-lg)' }}>
          Run Rate by Over
        </h3>
        <RunRateChart points={centre.stats.runRateByOver} />
      </Card>
    </div>
  );

  const tabs = [
    { id: 'live', label: 'Live', content: liveContent },
    { id: 'scorecard', label: 'Scorecard', content: scorecardContent },
    { id: 'commentary', label: 'Commentary', content: commentaryContent },
    { id: 'overs', label: 'Overs', content: oversContent },
    { id: 'stats', label: 'Stats', content: statsContent },
  ];

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <MatchHeader
        match={centre.match}
        score={centre.score}
        status={centre.status}
        target={centre.match.target}
        legalBallsLeft={centre.match.legalBallsLeft}
      />

      <div className="centre-grid-desktop">
        <Tabs tabs={tabs} defaultTab="live" paramName="tab" />

        {/* Right commentary rail on 1280px+ screens */}
        <aside aria-label="Live commentary sidebar">
          <Card>
            <h2 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--text-xl)' }}>
              Ball-by-Ball
            </h2>
            <CommentaryFeed balls={centre.balls} pageSize={15} />
          </Card>
        </aside>
      </div>

      {import.meta.env.DEV ? (
        <div className="dev-floating-panel">
          <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>
            seq #{centre.lastSeq}
          </span>
          <Button onClick={() => centre.simulateDisconnect(8000)}>
            Simulate disconnect
          </Button>
        </div>
      ) : null}
    </div>
  );
}
