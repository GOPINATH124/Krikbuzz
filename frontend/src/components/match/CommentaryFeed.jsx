import { Fragment, memo, useState } from 'react';
import { Button } from '../common/Button.jsx';
import { Skeleton } from '../common/Skeleton.jsx';
import { BallDot } from './BallDot.jsx';
import { totalRuns, wickets } from '../../utils/cricket.js';

export const CommentaryFeed = memo(function CommentaryFeed({ balls = [], pageSize = 60 }) {
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const ordered = [...balls].reverse();
  const visible = ordered.slice(0, visibleCount);
  const hasOlder = ordered.length > visibleCount;

  // Group runs/wickets per over for summary header rows.
  const overSummaries = new Map();
  for (const ball of balls) {
    const arr = overSummaries.get(ball.over) || [];
    arr.push(ball);
    overSummaries.set(ball.over, arr);
  }

  let lastOverHeader = null;

  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      style={{ display: 'grid', gap: 'var(--space-1)' }}
    >
      {visible.map((ball) => {
        const showHeader = ball.over !== lastOverHeader;
        lastOverHeader = ball.over;
        const overBalls = overSummaries.get(ball.over) || [];
        const oRuns = totalRuns(overBalls);
        const oWkts = wickets(overBalls);
        const isWicket = Boolean(ball.wicket);

        return (
          <Fragment key={ball.seq}>
            {showHeader ? (
              <div
                style={{
                  marginTop: 'var(--space-2)',
                  padding: 'var(--space-1) var(--space-2)',
                  background: 'var(--surface-2)',
                  borderRadius: '8px',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                  color: 'var(--muted)',
                }}
              >
                Over {ball.over + 1} · {oRuns} runs · {oWkts} wicket{oWkts === 1 ? '' : 's'}
              </div>
            ) : null}

            <div className={`comm-row${isWicket ? ' comm-row-wicket' : ''}`}>
              <span className="muted tabular-score" style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>
                {ball.over}.{ball.ballInOver}
              </span>
              <BallDot ball={ball} />
              <div style={{ fontSize: 'var(--text-sm)' }}>
                {ball.commentary ? (
                  <>
                    <span style={{ fontWeight: isWicket || ball.runs >= 4 ? 700 : 400 }}>
                      {ball.commentary}
                    </span>
                    {isWicket ? (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--live)', marginTop: 2 }}>
                        {ball.wicket.playerOut} ({ball.wicket.kind})
                      </div>
                    ) : null}
                  </>
                ) : (
                  <Skeleton height={14} width="70%" />
                )}
              </div>
            </div>
          </Fragment>
        );
      })}

      {hasOlder ? (
        <div style={{ textAlign: 'center', marginTop: 'var(--space-3)' }}>
          <Button onClick={() => setVisibleCount((c) => c + pageSize)}>Load older</Button>
        </div>
      ) : null}
    </div>
  );
});
