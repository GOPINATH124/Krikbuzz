import { Router } from 'express';
import { store } from '../store/index.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { VALID_BUCKETS } from '../services/scoring.js';
import { answerMatchQuestion } from '../services/llm.js';
import { emitBall } from '../services/simulator.js';

export const matchesRouter = Router();

function formatMatch(match) {
  return {
    id: match.matchId,
    title: match.title,
    teams: match.teams,
    status: match.status,
    currentInnings: match.currentInnings,
    battingTeam: match.battingTeam,
    bowlingTeam: match.bowlingTeam,
    runs: match.runs,
    wickets: match.wickets,
    overs: match.overs,
    ballsInCurrentOver: match.ballsInCurrentOver,
    target: match.target,
    lastSeq: match.lastSeq,
  };
}

matchesRouter.get('/', async (_req, res, next) => {
  try {
    const matches = await store.listMatches();
    res.json({ matches: matches.map(formatMatch) });
  } catch (err) {
    next(err);
  }
});

matchesRouter.get('/:id/balls', async (req, res, next) => {
  try {
    const match = await store.findMatchById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const rawSince = Number(req.query.since);
    const since = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;
    const balls = await store.getBallsSince(match.matchId, since);

    return res.json({ balls });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/predictions', requireAuth, async (req, res, next) => {
  try {
    const match = await store.findMatchById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const { innings, over, bucket } = req.body || {};
    if (!Number.isInteger(innings) || innings < 1) {
      return res.status(400).json({ error: 'innings must be a positive integer' });
    }
    if (!Number.isInteger(over) || over < 0) {
      return res.status(400).json({ error: 'over must be a non-negative integer' });
    }
    if (!VALID_BUCKETS.includes(bucket)) {
      return res.status(400).json({ error: 'bucket must be "0-5", "6-10", or "11+"' });
    }

    const prediction = await store.upsertPrediction({
      matchId: match.matchId,
      userId: req.user.id,
      userName: req.user.name,
      innings,
      over,
      bucket,
    });

    return res.status(201).json({ prediction });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.get('/:id/leaderboard', async (req, res, next) => {
  try {
    const match = await store.findMatchById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const leaderboard = await store.getLeaderboard(match.matchId);
    return res.json({ leaderboard });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/chat', requireAuth, async (req, res, next) => {
  try {
    const match = await store.findMatchById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const { text } = req.body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'text is required' });
    }

    const message = await store.addChatMessage({
      matchId: match.matchId,
      userId: req.user.id,
      userName: req.user.name,
      text: text.trim().slice(0, 500),
    });

    return res.status(201).json({ message });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/ask', async (req, res, next) => {
  try {
    const match = await store.findMatchById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const { question } = req.body || {};
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'question is required' });
    }

    const recentBalls = await store.getRecentBalls(match.matchId, 12);
    const answer = await answerMatchQuestion(match, recentBalls, question.trim());

    return res.json({ answer });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/simulate', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const match = await store.findMatchById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const rawCount = Number(req.body?.count);
    const count = Number.isInteger(rawCount) && rawCount >= 1 ? Math.min(rawCount, 12) : 1;

    const balls = [];
    for (let i = 0; i < count; i += 1) {
      const overrides = count === 1 ? req.body : {};
      const ball = await emitBall(match.matchId, overrides);
      if (ball) balls.push(ball);
    }

    return res.status(201).json({ ball: balls[balls.length - 1] || null, balls });
  } catch (err) {
    return next(err);
  }
});
