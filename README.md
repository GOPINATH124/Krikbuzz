# Krikbuzz Live Backend

Real-time cricket match centre backend built with Node.js 20, Express, MongoDB Atlas + Mongoose, native WebSockets (`ws`), JWT + bcrypt, and Groq/Gemini LLM support.

## Setup

1. Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run tests (`node:test` + `supertest`):
   ```bash
   npm test
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

## Endpoints

- `GET /api/health` -> `{"status":"ok"}`
- `POST /api/auth/signup` `{email, password, name}` -> `{"token":"...","user":{...}}`
- `POST /api/auth/login` `{email, password}` -> `{"token":"...","user":{...}}`
- `GET /api/matches`
- `GET /api/matches/:id/balls?since=<seq>` -> `{"balls":[...]}`
- `WS /ws?matchId=<id>&since=<seq>` -> JSON events with `"type":"ball"` and increasing integer `"seq"`
- `POST /api/matches/:id/predictions` `{innings, over, bucket}` (`"0-5"`, `"6-10"`, `"11+"`)
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat` `{text}`
- `POST /api/matches/:id/ask` `{question}` -> `{"answer":"..."}`
- `POST /api/matches/:id/simulate` (admin only)
