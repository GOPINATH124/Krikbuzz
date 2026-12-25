# Backend API Field Notes

Verified directly from `backend/src/models/*` and `backend/src/routes/*`.

| Entity / Endpoint | Exact Fields |
|---|---|
| `GET /api/health` | `{ status: "ok" }` |
| `POST /api/auth/signup` / `login` | `{ token, user: { id, email, name, role, createdAt } }` |
| `Match` (`GET /api/matches`) | `{ id, _id, title, teams: { home, away }, status, currentInnings, scoreboard: { innings, runs, wickets, legalBalls, overs, runRate, runsPerOver } }` |
| `Ball` (`GET /api/matches/:id/balls?since=` & WS `type:"ball"`) | `{ type: "ball", seq, matchId, innings, over, ballInOver, runs, extras: { type, runs } \| null, wicket: { kind, playerOut } \| null, batter, bowler, commentary, createdAt }` |
| `Leaderboard` (`GET /api/matches/:id/leaderboard`) | `{ leaderboard: [{ rank, userId, name, points }] }` |
| `ChatMessage` (`POST /api/matches/:id/chat`) | `{ message: { _id, matchId, userId, userName, text, createdAt } }` |
| `Ask` (`POST /api/matches/:id/ask`) | `{ answer }` |
| `Error body` | `{ error: { code, message } }` (+ `Retry-After` header on `429`) |
