# Krikbuzz Live — Frontend Architecture

## Data Flow Diagram

```mermaid
flowchart LR
  Pages["Pages & Components"] --> Hooks["Hooks (useMatches, useMatchCentre, useChat, useAsk, usePredictions)"]
  Hooks --> API["services/api.js (VITE_USE_MOCK switch)"]
  API -->|"USE_MOCK=true"| Mock["services/mockApi.js"]
  API -->|"USE_MOCK=false"| Client["services/apiClient.js (fetch + Bearer + timeout)"]
  Client --> Backend["Express Backend (/api/*)"]
  Hooks --> Feed["hooks/useMatchFeed.js"]
  Feed -->|"Later: WS /ws?matchId=&since="| Backend
  Client <--> SW["public/sw.js (krikbuzz-v1)"]
```

---

## Ball Data Flow & Derived Numbers

- **Single source of truth:** Raw `balls` come from `useMatchFeed(matchId)`.
- **Derived stats:** Score, overs, run rate, current batters, partnership, scorecard, bowling figures, fall of wickets, and run-rate chart points are all computed on the fly via pure functions in `src/utils/cricket.js` and memoized with `useMemo` in `useMatchCentre.js`.
- **Legal balls rule:** Wides and no-balls add runs to `totalRuns` and `extras` but return `false` from `isLegal(ball)`, so they never advance `overs` or `ballInOver`.

---

## Client Reconnect-Replay Design

1. `useMatchFeed` tracks `lastSeq` (highest `seq` applied to state).
2. On disconnect or reconnect, the client requests missed balls with `since=lastSeq`.
3. `mergeBallsUnique(existing, incoming)` filters out any ball with `seq <= lastSeq`, sorts strictly ascending by `seq`, and appends with zero duplicates and zero gaps.

---

## State Management & Error Handling

- **Why Hooks + Context (no Redux):** Only authentication (`AuthContext`) is truly global; everything else is screen-scoped data managed cleanly by custom hooks (`useAsync`, `useMatches`, `useMatchCentre`, `usePredictions`, `useLeaderboard`, `useChat`, `useAsk`).
- **Centralized errors:** `apiClient.js` maps network failures and 10s timeouts to `ApiError` (`status: 0`), parses `Retry-After` headers for `429` countdowns, and clears the token on `401` (triggering `AuthContext`'s session-expired notice).
- **Resilience:** Top-level `ErrorBoundary`, lazy-loaded heavy routes with `Suspense` skeletons, `404` page, and `OfflineNotice` (`navigator.onLine`).

---

## Offline / Service Worker Strategy (`public/sw.js`)

- **Cached (Stale-While-Revalidate, `krikbuzz-api-v1`, capped at 12 entries):**
  - `GET /api/matches`
  - `GET /api/matches/:id/balls`
- **NEVER cached (`swPolicy.js`):**
  - Non-`GET` requests
  - Any request with an `Authorization` header
  - `/api/auth/*`, `/chat`, `/ask`, `/predictions`, `/leaderboard`, `/simulate`
  - WebSocket (`ws:` / `wss:`) traffic

---

## Front-End Bottlenecks at 100,000 Fans & Fixes

- **Commentary DOM growth:** Mitigated today by slicing to the latest 60 balls with `"Load older"`; add list virtualization for full multi-day matches.
- **Re-renders on high-frequency events:** `MatchHeader` and `CommentaryFeed` use `React.memo` and derived stats use `useMemo`; split heavy tabs into separate memoized components if ball rate increases.
- **Bundle size:** Heavy routes (`MatchCentre`, `Predictions`, `Chat`, `Ask`, `Admin`) are lazy-loaded via `React.lazy`.
