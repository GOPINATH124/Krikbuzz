import { useState } from 'react';
import { BottomSheet } from '../components/common/BottomSheet.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { Chip } from '../components/common/Chip.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { LiveBadge } from '../components/common/LiveBadge.jsx';
import { SectionHeader } from '../components/common/SectionHeader.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { TeamCrest } from '../components/common/TeamCrest.jsx';

const TOKENS = [
  { name: '--bg', hex: '#0B0B0D' },
  { name: '--surface', hex: '#17171A' },
  { name: '--surface-2', hex: '#212126' },
  { name: '--line', hex: '#2C2C33' },
  { name: '--accent', hex: '#FF8A1F' },
  { name: '--live', hex: '#E5383B' },
  { name: '--success', hex: '#2FBF71' },
  { name: '--gold', hex: '#E5B53B' },
  { name: '--lime', hex: '#D8F3A8' },
  { name: '--lavender', hex: '#D9D4F7' },
  { name: '--sky', hex: '#CFE8F7' },
  { name: '--scorecard', hex: '#F2F2F2' },
];

export function StyleguidePage() {
  const [chipActive, setChipActive] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
      <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Design System Styleguide</h1>

      <section>
        <SectionHeader title="Color Tokens" />
        <div style={{ display: 'grid', gap: 'var(--space-3)', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {TOKENS.map((t) => (
            <Card key={t.name} style={{ padding: 'var(--space-3)' }}>
              <div
                style={{
                  height: 44,
                  borderRadius: 10,
                  background: `var(${t.name})`,
                  border: '1px solid var(--line)',
                  marginBottom: 'var(--space-2)',
                }}
              />
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>{t.name}</div>
              <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>{t.hex}</div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Buttons & Chips" />
        <Card style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="primary">Primary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" loading>Loading</Button>
          <Chip pressed={chipActive} onClick={() => setChipActive((v) => !v)}>
            Cricket Chip
          </Chip>
          <Chip disabled>Disabled Chip</Chip>
          <LiveBadge />
        </Card>
      </section>

      <section>
        <SectionHeader title="Team Crests & Bottom Sheet" />
        <Card style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center', flexWrap: 'wrap' }}>
          <TeamCrest code="IND" color="#1E3A8A" size={44} />
          <TeamCrest code="AUS" color="#065F46" size={44} />
          <TeamCrest code="ENG" color="#7C2D12" size={44} />
          <Button onClick={() => setSheetOpen(true)}>Open BottomSheet</Button>
        </Card>
      </section>

      <section>
        <SectionHeader title="Skeleton, Empty & Error States" />
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          <Card style={{ display: 'grid', gap: 'var(--space-2)' }}>
            <Skeleton height={24} width="60%" />
            <Skeleton height={16} width="90%" />
          </Card>
          <EmptyState title="No predictions yet" description="Pick a run bucket before the next over starts." />
          <ErrorState message="Could not fetch match data." onRetry={() => {}} />
        </div>
      </section>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Sample Sheet">
        <p className="muted" style={{ marginTop: 0 }}>Press Escape or click outside to close.</p>
      </BottomSheet>
    </div>
  );
}
