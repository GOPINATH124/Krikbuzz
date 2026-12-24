import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Info, Lock } from 'lucide-react';
import { USE_MOCK } from '../config/env.js';
import { BottomSheet } from '../components/common/BottomSheet.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePredictions } from '../hooks/usePredictions.js';
import { BUCKETS } from '../utils/predictions.js';

const BUCKET_HINTS = {
  '0-5': 'Low scoring',
  '6-10': 'Medium scoring',
  '11+': 'High scoring',
};

function pointsChipClass(points) {
  if (points === 10) return 'pts-chip pts-10';
  if (points === 3) return 'pts-chip pts-3';
  return 'pts-chip pts-0';
}

export function PredictionsPage() {
  const { isAuthenticated, loginDemoFan } = useAuth();
  const pred = usePredictions('demo');
  const [selectedBucket, setSelectedBucket] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const isLocked = pred.target.locked;
  const isSubmitted = Boolean(pred.myPrediction);
  const approxSeconds = pred.target.legalBallsLeft * 3;

  async function handleSubmit() {
    if (!selectedBucket || isLocked || isSubmitted) return;
    await pred.submit(selectedBucket);
  }

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Over Predictions</h1>
        <Button variant="ghost" onClick={() => setHelpOpen(true)}>
          <Info size={16} />
          <span>How scoring works</span>
        </Button>
      </div>

      {!isAuthenticated ? (
        <Card style={{ display: 'grid', gap: 'var(--space-3)', textAlign: 'center', padding: 'var(--space-5)' }}>
          <h2 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>Log in to predict</h2>
          <p className="muted" style={{ margin: 0 }}>
            Pick the runs bucket for the next over and climb the match leaderboard.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <Link to="/login" className="kb-btn kb-btn-primary">Go to Login</Link>
            {USE_MOCK ? (
              <Button onClick={() => loginDemoFan()}>Use demo fan</Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      {pred.loadError ? (
        <ErrorState
          message={
            pred.loadError.status === 0
              ? 'Cannot reach the server'
              : pred.loadError.message || 'Could not load predictions.'
          }
          onRetry={pred.reload}
        />
      ) : pred.loading ? (
        <div className="pred-top-row" style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <Card><Skeleton height={180} /></Card>
          <Card><Skeleton height={110} /></Card>
        </div>
      ) : (
        <div className="pred-grid">
          <div className="pred-top-row" style={{ display: 'grid', gap: 'var(--space-4)' }}>
            {/* Next Over Prediction Card */}
            <Card style={{ display: 'grid', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>
                    Over {pred.target.over + 1}
                  </h2>
                  <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>
                    Innings {pred.target.innings}
                  </span>
                </div>
                <span
                  className="pts-chip"
                  style={{
                    background: isLocked ? 'rgba(229,56,59,0.2)' : 'rgba(47,191,113,0.2)',
                    color: isLocked ? 'var(--live)' : 'var(--success)',
                  }}
                >
                  {isLocked ? <><Lock size={12} style={{ marginRight: 4 }} /> Locked</> : 'Open'}
                </span>
              </div>

              <div aria-live="polite" className="muted" style={{ fontSize: 'var(--text-sm)' }}>
                {isLocked
                  ? 'Over in progress, results soon.'
                  : `Locks when the next ball is bowled · ${pred.target.legalBallsLeft} legal balls left (approx ${approxSeconds}s)`}
              </div>

              <div className="bucket-row" role="group" aria-label="Run buckets">
                {BUCKETS.map((bucket) => {
                  const active = isSubmitted
                    ? pred.myPrediction.bucket === bucket
                    : selectedBucket === bucket;
                  return (
                    <button
                      key={bucket}
                      type="button"
                      className="bucket-btn"
                      aria-pressed={active}
                      disabled={isLocked || isSubmitted || !isAuthenticated}
                      onClick={() => setSelectedBucket(bucket)}
                    >
                      <span style={{ fontSize: 'var(--text-xl)', fontWeight: 800 }}>{bucket}</span>
                      <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-body)', opacity: 0.8 }}>
                        {BUCKET_HINTS[bucket]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {pred.error ? (
                <div role="alert" style={{ color: 'var(--live)', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                  {pred.error}
                </div>
              ) : null}

              <div aria-live="polite">
                {isSubmitted ? (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      color: 'var(--success)',
                      fontWeight: 700,
                    }}
                  >
                    <CheckCircle2 size={18} />
                    <span>Submitted: {pred.myPrediction.bucket}</span>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    loading={pred.submitting}
                    disabled={!selectedBucket || isLocked || !isAuthenticated}
                    onClick={handleSubmit}
                    style={{ width: '100%' }}
                  >
                    Lock in prediction
                  </Button>
                )}
              </div>
            </Card>

            {/* Points Summary Card */}
            <Card style={{ display: 'grid', gap: 'var(--space-2)' }}>
              <span className="muted" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>
                YOUR POINTS
              </span>
              <div
                className="tabular-score"
                style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}
              >
                {pred.points}
              </div>
              <div className="muted" style={{ fontSize: 'var(--text-sm)' }}>
                {pred.rank ? `Rank #${pred.rank} of ${pred.totalFans} fans` : `Unranked · ${pred.totalFans} fans`}
              </div>
            </Card>
          </div>

          {/* Prediction History */}
          <section aria-label="Prediction history" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <h2 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>Your History</h2>
            {pred.history.length === 0 ? (
              <EmptyState
                title="No predictions yet"
                description="Your predictions will appear here after the next over."
              />
            ) : (
              pred.history.map((item) => (
                <Card
                  key={`${item.innings}-${item.over}`}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      Over {item.over + 1} · Picked {item.bucket}
                    </div>
                    <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>
                      {item.scored ? `Actual runs: ${item.actualRuns}` : 'Pending over completion'}
                    </div>
                  </div>
                  <span className={pointsChipClass(item.points || 0)}>
                    {item.scored ? `+${item.points} pts` : 'Pending'}
                  </span>
                </Card>
              ))
            )}
          </section>
        </div>
      )}

      <BottomSheet open={helpOpen} onClose={() => setHelpOpen(false)} title="How scoring works">
        <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>
          <li><strong>10 points</strong> for the exact bucket (0-5, 6-10, or 11+).</li>
          <li><strong>3 points</strong> for an adjacent bucket (0-5 and 6-10, or 6-10 and 11+).</li>
          <li><strong>0 points</strong> for opposite buckets (0-5 vs 11+).</li>
          <li>One prediction per fan per over, locked automatically when the over starts.</li>
        </ul>
      </BottomSheet>
    </div>
  );
}
