import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { Button } from '../src/components/common/Button.jsx';
import { Chip } from '../src/components/common/Chip.jsx';
import { BottomSheet } from '../src/components/common/BottomSheet.jsx';
import { AppShell } from '../src/components/layout/AppShell.jsx';

describe('Base components & AppShell', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('Button loading state disables clicks', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <Button variant="primary" loading onClick={onClick}>
          Submit
        </Button>
      );
    });

    const btn = container.querySelector('button');
    expect(btn.disabled).toBe(true);
    act(() => {
      btn.click();
    });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('Chip toggles aria-pressed when clicked', () => {
    function Harness() {
      const [pressed, setPressed] = useState(false);
      return (
        <Chip pressed={pressed} onClick={() => setPressed((p) => !p)}>
          Cricket
        </Chip>
      );
    }

    act(() => {
      root.render(<Harness />);
    });

    const chip = container.querySelector('button');
    expect(chip.getAttribute('aria-pressed')).toBe('false');

    act(() => {
      chip.click();
    });
    expect(chip.getAttribute('aria-pressed')).toBe('true');
  });

  it('BottomSheet closes on Escape key', () => {
    const onClose = vi.fn();
    act(() => {
      root.render(
        <BottomSheet open onClose={onClose} title="More">
          <button type="button">Fan Chat</button>
        </BottomSheet>
      );
    });

    expect(container.querySelector('[role="dialog"]')).not.toBeNull();

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('desktop navigation shows all seven items', () => {
    act(() => {
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <AppShell />
          </MemoryRouter>
        </AuthProvider>
      );
    });

    const desktopNav = container.querySelector('nav[aria-label="Main navigation"]');
    const links = [...desktopNav.querySelectorAll('a')];
    expect(links).toHaveLength(7);
    expect(links.map((a) => a.textContent)).toEqual([
      'Home',
      'Live Matches',
      'Predictions',
      'Leaderboard',
      'Fan Chat',
      'Ask the Match',
      'Login / Signup',
    ]);
  });
});
