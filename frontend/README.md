# Krikbuzz Live — Frontend

Real-time cricket match centre built with **React 18**, **Vite**, **React Router v6**, **lucide-react**, plain CSS with design tokens, and **Vitest**.

---

## Setup

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```
2. **Environment file (`.env.example`):**
   Copy `.env.example` to `.env`:
   - `VITE_API_URL=http://localhost:4000` — Backend REST API base URL (no trailing slash).
   - `VITE_WS_URL=ws://localhost:4000` — Backend WebSocket base URL for `/ws?matchId=&since=`.
   - `VITE_USE_MOCK=true` — When `"true"`, `src/services/api.js` uses `mockApi.js` (no backend needed). When `"false"`, it calls the real backend via `apiClient.js`.
3. **Run dev server, tests, and build:**
   ```bash
   npm run dev     # http://localhost:5173
   npm test        # Vitest unit & component tests
   npm run build   # production build in dist/
   npm run preview # preview production build + service worker
   ```

---

## Demo Logins (Mock Mode Only)

- **Fan:** `fan@krikbuzz.local` / `fan12345`
- **Admin:** `admin@krikbuzz.local` / `AdminPass123`

*(Marked demo-only; never use these credentials in production.)*

---

## Folder Structure

```
frontend/
  public/
    icon.svg
    manifest.webmanifest
    sw.js
  src/
    components/{auth,common,layout,match}/
    config/env.js
    context/AuthContext.jsx
    data/          # mock data (imported only by services/hooks)
    hooks/
    pages/
    services/      # tokenStore.js, apiClient.js, mockApi.js, api.js
    styles/        # tokens.css, global.css, match.css, centre.css, predictions.css, chat.css
    utils/         # cricket.js, matchMapper.js, predictions.js, chat.js, ask.js, validators.js, swPolicy.js
    App.jsx
    main.jsx
  tests/
```

---

## Feature Status

| Feature | Status | Notes |
|---|---|---|
| Live scoreboard & Home/Live pages | Done | Quiet 10s polling, URL filters (`?filter=`), score flash |
| Ball-by-ball feed (`useMatchFeed`) | Done | Mock 3s feed with `seq` de-duplication & `simulateDisconnect()` replay |
| Reconnect replay (`since=<seq>`) | Done | Tested in `useMatchFeed.test.jsx` |
| Match Centre (5 tabs) | Done | Live, Scorecard, Commentary, Overs, Stats + WAI-ARIA Tabs |
| Predictions (`/predictions`) | Done | Bucket locking, 10/3/0 scoring, history, scoring BottomSheet |
| Leaderboard (`/leaderboard`) | Done | Podium (handles `< 3`), `<ol>` ranks, `"You"` highlight, mobile sticky bar |
| Fan Chat (`/chat`) | Done | 5/10s rate limit countdown, 422 moderation notice, near-bottom auto-scroll |
| Ask the Match (`/ask`) | Done | Grounded answers verbatim, example chips, neutral refusals, Retry |
| Auth & Roles (`/login`, `/signup`, `/admin`) | Done | `AuthContext`, `ProtectedRoute`, `AdminRoute`, accessible avatar user menu |
| Responsive UI (360–1280px) | Done | Bottom tab bar `< 1024px`, top nav `>= 1024px`, safe-area insets |
| Accessibility | Done | Skip link, focus rings, `RouteFocusManager`, WAI-ARIA tabs/dialog/menu, reduced motion |
| PWA offline scorecard | Partial | `manifest.webmanifest` + `sw.js` + `swPolicy.js` done; DevTools offline preview check pending |
| Wicket alerts (browser Notification) | Not done | Planned as optional enhancement |

---

## Accessibility

- Skip-to-main-content link and semantic landmarks (`<header>`, `<nav>`, `<main id="main">`).
- `RouteFocusManager` updates `document.title` and moves focus to the page `<h1>` on every route change.
- Visible 2px orange focus rings (`:focus-visible`), minimum 44px tap targets, `aria-label` on icon buttons.
- WAI-ARIA patterns for `Tabs` (arrow/Home/End keys), `BottomSheet` (focus trap, `Escape`, focus restore), and User Menu (`aria-haspopup`, `Escape`, click outside).
- `@media (prefers-reduced-motion: reduce)` disables pulse, shimmer, slide, and score-flash animations.

---

## Known Trade-Offs

- **Token in `localStorage`:** Simple for a competition demo with `try/catch` memory fallback; a production app should consider `HttpOnly` cookies to mitigate XSS.
- **Polling vs WebSocket:** Home/Live/Leaderboard poll quietly (`10–15s`), while Match Centre uses `useMatchFeed` (ready for native WebSocket `/ws?matchId=&since=`).
- **Mock mode:** `VITE_USE_MOCK=true` enables full UI testing without the backend running; switch to `false` to talk to Express + MongoDB.

---

## AI Usage Log

- **Antigravity (Gemini Helium / Hydrogen):** Used to scaffold the Vite/React frontend, CSS design tokens, reusable base components, pure cricket/prediction/chat helpers, `apiClient`/`mockApi` layer, all pages (`Home`, `Live`, `MatchCentre`, `Predictions`, `Leaderboard`, `Chat`, `Ask`, `Login`, `Signup`, `Admin`), PWA manifest/service worker, Vitest test suites, and documentation.
