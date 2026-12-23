# Krikbuzz Live — Architecture

## System Overview

```mermaid
flowchart LR
  Client["Frontend / WS Client"] -->|"HTTPS / REST"| API["Express API"]
  Client <-->|"WS /ws?matchId=...&since=..."| WSHub["WebSocket Hub"]
  API -->|"Read / Write"| Mongo["MongoDB Atlas"]
  API -->|"Publish Chat / Ask"| LLM["Groq or Gemini LLM"]
  Sim["Demo Simulator (3s)"] -->|"Atomic $inc + Save"| Mongo
  Sim -->|"Publish Ball"| WSHub
  Sim -->|"Unawaited Async"| Commentary["Async Commentary + Summary"]
  Commentary -->|"Generate"| LLM
  Commentary -->|"Update & Broadcast"| WSHub
  WSHub <-->|"Optional REDIS_URL"| Redis["Redis Pub/Sub"]
```

---

## Data Model

| Collection | Key Fields | Indexes |
|---|---|---|
| `users` | `_id`, `email`, `passwordHash`, `name`, `role` (`"fan"` \| `"admin"`), `createdAt` | Unique index on `email` |
| `matches` | `_id` (e.g. `"demo"`), `title`, `teams`, `status`, `currentInnings`, `inningsSummaries[]`, `createdAt` | Primary `_id` |
| `balls` | `matchId`, `seq`, `innings`, `over`, `ballInOver`, `runs`, `extras`, `wicket`, `batter`, `bowler`, `commentary`, `createdAt` | Unique compound index on `(matchId, seq)`; index on `matchId` |
| `counters` | `_id` (`matchId`), `seq` | Primary `_id` (updated atomically via `findOneAndUpdate` + `$inc`) |
| `predictions` | `matchId`, `userId`, `userName`, `innings`, `over`, `bucket`, `points`, `scored`, `createdAt` | Unique compound index on `(matchId, userId, innings, over)` |
| `chatmessages` | `matchId`, `userId`, `userName`, `text`, `createdAt` | Index on `matchId` |

---

## Reconnect-Replay Design

To guarantee **zero gaps and zero duplicates** when a client connects or reconnects to `/ws?matchId=<id>&since=<seq>`:

1. **Mark & Buffer:** On connection, the server immediately sends `{"type":"hello"}`, registers the client in the match room with `replaying = true` and `lastSentSeq = since`, and buffers any live balls arriving during replay.
2. **Replay from DB:** The server queries `balls` with `seq > since` sorted ascending and sends each ball, updating `lastSentSeq`.
3. **Flush & Switch to Live:** Buffered live balls are sorted ascending, any with `seq > lastSentSeq` are sent, the buffer is cleared, and `replaying` is set to `false`.

Dead sockets are detected and terminated using periodic WebSocket `ping` / `pong` heartbeats.

---

## How AI Is Grounded

- **Ball Commentary:** Prompted with **only** the single ball's `{ batter, bowler, runs, extras, wicket }`, executed asynchronously after the ball is saved and broadcast, with a template fallback if the LLM fails or times out.
- **Q&A (`POST /api/matches/:id/ask`):**
  1. Out-of-scope questions (e.g. `"Who will win the World Cup?"`) are refused immediately.
  2. Match facts (`currentScore`, `runRate`, `wickets`, `sixes`, `fours`, `topScorer`, `bowlerFigures`) are computed deterministically from stored balls.
  3. The LLM receives **only** those facts with the strict system prompt: *"Answer only from the provided data. Never invent numbers. If the data does not contain the answer, say you cannot answer."*
  4. A numeric post-check verifies every number in the LLM response exists in the supplied facts; otherwise, a deterministic fact-based answer is returned.
- **Chat Moderation:** Fast local blocklist first pass followed by strict JSON-only LLM classification (`{"allowed":boolean,"reason":string}`), falling back to the local blocklist on failure.

---

## Trade-Offs & Scaling to 100,000 Fans

| Area | Current Design | What Breaks at 100,000 Concurrent Fans | How to Fix It |
|---|---|---|---|
| **WebSocket Fanout** | Single-process `ws` rooms (plus optional `REDIS_URL` pub/sub) | A single Node.js process hits file-descriptor, memory, and event-loop limits around ~10k–50k sockets | Run multiple stateless WS nodes behind an L7 load balancer with Redis Pub/Sub (or NATS/Kafka) |
| **Chat Rate Limiter** | In-memory `Map` sliding window (`rateLimiter.js`) | Per-process memory is not shared across instances (users bypass limits by hitting different nodes) | Move sliding-window state to Redis (`ZSET` + Lua script) |
| **Simulator & DB Writes** | Simulator runs inside the API process | Multiple API instances would each run a simulator; `getAllBalls` scans grow with match length | Run a single leader-elected simulator worker (e.g. Redis lock) and cache/maintain incremental match scoreboards |
| **LLM Latency** | Synchronous on `/ask` and `/chat` moderation; async on commentary | High `/ask` or `/chat` volume hits LLM rate limits and adds p95 latency | Cache common `/ask` answers per `seq`, batch/queue moderation, and keep commentary strictly async |
