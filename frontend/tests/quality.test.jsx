import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { classifyRequest } from '../src/utils/swPolicy.js';
import { getTitleForPath, RouteFocusManager } from '../src/hooks/usePageMeta.js';
import { ErrorBoundary } from '../src/components/common/ErrorBoundary.jsx';

describe('PWA policy, ErrorBoundary, and route focus manager', () => {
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
    vi.restoreAllMocks();
  });

  it('swPolicy caches only public match/ball GETs and never caches auth/chat/ask/predictions/leaderboard', () => {
    expect(classifyRequest('http://localhost:4000/api/matches', 'GET', false)).toBe('cache-swr');
    expect(classifyRequest('http://localhost:4000/api/matches/demo/balls?since=0', 'GET', false)).toBe('cache-swr');

    // Never cache sensitive, mutating, auth-header, or WS requests.
    expect(classifyRequest('http://localhost:4000/api/matches', 'GET', true)).toBe('never-cache');
    expect(classifyRequest('http://localhost:4000/api/matches/demo/balls', 'POST', false)).toBe('never-cache');
    expect(classifyRequest('http://localhost:4000/api/auth/login', 'POST', false)).toBe('never-cache');
    expect(classifyRequest('http://localhost:4000/api/matches/demo/chat', 'GET', false)).toBe('never-cache');
    expect(classifyRequest('http://localhost:4000/api/matches/demo/ask', 'POST', false)).toBe('never-cache');
    expect(classifyRequest('http://localhost:4000/api/matches/demo/predictions', 'GET', false)).toBe('never-cache');
    expect(classifyRequest('http://localhost:4000/api/matches/demo/leaderboard', 'GET', false)).toBe('never-cache');
    expect(classifyRequest('ws://localhost:4000/ws?matchId=demo', 'GET', false)).toBe('never-cache');
  });

  it('ErrorBoundary catches render errors and shows Reload screen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    function Boom() {
      throw new Error('Crash test');
    }

    act(() => {
      root.render(
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>
      );
    });

    expect(container.textContent).toContain('Something went wrong');
    expect(container.textContent).toContain('Reload');
  });

  it('RouteFocusManager updates document.title and focuses page h1', () => {
    expect(getTitleForPath('/match/demo')).toBe('Match Centre | Krikbuzz Live');
    expect(getTitleForPath('/predictions')).toBe('Predictions | Krikbuzz Live');

    act(() => {
      root.render(
        <MemoryRouter initialEntries={['/match/demo']}>
          <RouteFocusManager />
          <main id="main">
            <h1>India vs Australia</h1>
          </main>
        </MemoryRouter>
      );
    });

    expect(document.title).toBe('Match Centre | Krikbuzz Live');
    expect(document.activeElement.tagName).toBe('H1');
  });
});
