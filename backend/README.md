# Krikbuzz Live — Backend

Real-time cricket match centre backend built with **Node.js 20**, **Express**, **MongoDB + Mongoose**, **native WebSockets (`ws`)**, **JWT + bcrypt**, **Groq / Gemini LLM**, and optional **Redis Pub/Sub**.

---

## Setup Steps

1. **Navigate to `backend/` and install dependencies:**
   ```bash
   cd backend
   npm install
   ```
2. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
   Fill in your MongoDB Atlas URI, JWT secret, admin credentials, and optional LLM / Redis keys.
3. **Start the server:**
   ```bash
   npm run dev     # development with --watch
   npm start       # production
   ```

---

## Environment Variables (`.env.example`)

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | HTTP & WebSocket server port | `4000` |
| `MONGODB_URI` | MongoDB Atlas connection string (optional in local/test mode; falls back to in-memory store if empty) | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key used to sign and verify Bearer JWTs | `replace-with-a-long-random-secret` |
| `ADMIN_EMAIL` | Admin email seeded on startup if missing | `admin@krikbuzz.local` |
| `ADMIN_PASSWORD` | Admin password seeded on startup if missing | `replace-with-strong-password` |
| `LLM_PROVIDER` | LLM provider (`groq` or `gemini`) | `groq` |
| `LLM_API_KEY` | API key for the chosen `LLM_PROVIDER` (optional; deterministic fallback used if empty) | *(empty)* |
| `CORS_ORIGINS` | Comma-separated list of allowed frontend origins | `http://localhost:5173,http://localhost:3000` |
| `REDIS_URL` | Optional Redis URL for multi-instance WebSocket pub/sub fanout | *(empty)* |

---

## Running Tests & Load Test

- **Run all unit & integration tests (`node:test` + `supertest`):**
  ```bash
  npm test
  ```
- **Run the 50-client WebSocket load & reconnect test:**
  ```bash
  node scripts/loadtest.js
  ```

---

## Demo-Only Test Logins

> **Warning:** These credentials are for **local demo and grading only**. Change them in `.env` before deploying.

- **Fan account** (auto-seeded on startup if missing):
  - Email: `fan@krikbuzz.local` (override with `FAN_EMAIL`)
  - Password: `fan12345` (override with `FAN_PASSWORD`)
- **Admin account** (auto-seeded on startup when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `.env`):
  - Email: value of `ADMIN_EMAIL` (e.g. `admin@krikbuzz.local`)
  - Password: value of `ADMIN_PASSWORD`

---

## Feature Status

| ID | Feature | Status | Notes |
|---|---|---|---|
| M1 | Express scaffold, `/api/health`, logger, error handler, DB retry | Done | `GET /api/health` -> `{"status":"ok"}` |
| M2 | User model, JWT + bcrypt auth, RBAC (`fan` / `admin`), seeding | Done | Server-enforced `"fan"` role on signup |
| M3 | Match, Ball, Counter (`$inc`), pure scoring utils, `/matches` & `/balls` | Done | Wides/no-balls excluded from legal balls |
| M4 | `"demo"` 3s simulator loop, innings/match reset, admin `/simulate` | Done | Resumes from stored `Counter` `seq` |
| M5 | Native `ws` `/ws` server, gapless replay buffer, heartbeats, load test | Done | `scripts/loadtest.js` tests 50 clients |
| M6 | Over predictions (`0-5`/`6-10`/`11+`), locking, 10/3/0 scoring, leaderboard | Done | Broadcasts `{"type":"leaderboard"}` |
| M7 | Match chat, 5/10s sliding-window rate limit, LLM/blocklist moderation | Done | In-memory rate limit (Redis needed at scale) |
| G1 | Optional Redis Pub/Sub multi-instance WebSocket fanout | Done | Works with or without `REDIS_URL` |
| G2 | 3-highlight AI innings summary on innings end | Done | Stored on `Match` and broadcast via WS |
| Bonus | Grounded `/api/matches/:id/ask` + async single-line commentary | Done | Number post-check + deterministic fallback |

---

## AI Usage Log

- **Antigravity (Gemini Hydrogen):** Used to scaffold the Express project structure, Mongoose models, pure cricket scoring utilities, JWT/RBAC middleware, WebSocket replay hub, simulator loop, prediction/leaderboard scoring, rate-limited moderated chat, grounded LLM `/ask` + innings summary services, Redis pub/sub bridge, `node:test` test suites, and documentation (`README.md`, `ARCHITECTURE.md`).
- **Runtime LLM (Groq / Gemini API via `fetch`):** Used at runtime for single-line ball commentary, JSON-only chat moderation, 3-highlight innings summaries, and grounded Q&A on `POST /api/matches/:id/ask` (with deterministic fallbacks when no API key is configured).
