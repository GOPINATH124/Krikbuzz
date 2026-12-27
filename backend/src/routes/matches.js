import { Router } from 'express';
import { matchStore } from '../services/matchStore.js';
import { predictionStore } from '../services/predictionStore.js';
import { chatStore } from '../services/chatStore.js';
import { moderateMessage, sanitizeChatText } from '../services/moderation.js';
import { generateText } from '../services/llm.js';
import {
  areNumbersGrounded,
  buildDeterministicAnswer,
  computeMatchFacts,
  isOutOfScopeQuestion,
} from '../services/matchFacts.js';
import { createSlidingWindowLimiter } from '../utils/rateLimiter.js';
import { wsHub } from '../ws/hub.js';
import { computeScoreboard, countLegalBalls, VALID_BUCKETS } from '../utils/scoring.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const chatRateLimiter = createSlidingWindowLimiter({
  windowMs: 10000,
  maxRequests: 5,
});
import {
  emitNextBall,
  isSimulatorRunning,
  startSimulator,
  stopSimulator,
} from '../services/simulator.js';

export const matchesRouter = Router();

matchesRouter.get('/', async (_req, res, next) => {
  try {
    const matches = await matchStore.listMatches();
    const enriched = await Promise.all(
      matches.map(async (match) => {
        const balls = await matchStore.getAllBalls(match._id);
        return {
          id: match._id,
          _id: match._id,
          title: match.title,
          teams: match.teams,
          status: match.status,
          venue: match.venue || '',
          format: match.format || 'T20',
          startTime: match.startTime || '',
          resultText: match.resultText || '',
          currentInnings: match.currentInnings,
          scoreboard: computeScoreboard(balls, match.currentInnings),
        };
      })
    );

    res.json({ matches: enriched });
  } catch (err) {
    next(err);
  }
});

matchesRouter.get('/:id/balls', async (req, res, next) => {
  try {
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const parsedSince = Number(req.query.since);
    const since = Number.isFinite(parsedSince) && parsedSince >= 0 ? Math.floor(parsedSince) : 0;
    const balls = await matchStore.getBallsSince(match._id, since);

    return res.json({ balls });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/predictions', requireAuth, async (req, res, next) => {
  try {
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const { innings, over, bucket } = req.body || {};
    if (!Number.isInteger(innings) || innings < 1) {
      const err = new Error('innings must be a positive integer');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      return next(err);
    }
    if (!Number.isInteger(over) || over < 0) {
      const err = new Error('over must be a non-negative integer');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      return next(err);
    }
    if (!VALID_BUCKETS.includes(bucket)) {
      const err = new Error('bucket must be "0-5", "6-10", or "11+"');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      return next(err);
    }

    const currentInnings = match.currentInnings || 1;
    const inningsBalls = await matchStore.getInningsBalls(match._id, currentInnings);
    const legalBalls = countLegalBalls(inningsBalls);
    const currentOver = Math.floor(legalBalls / 6);
    const hasStartedCurrentOver = inningsBalls.some((b) => b.over === currentOver);
    const nextOver = hasStartedCurrentOver ? currentOver + 1 : currentOver;

    if (innings < currentInnings || (innings === currentInnings && over < nextOver)) {
      const err = new Error('Over has already started and is locked for predictions');
      err.status = 409;
      err.code = 'OVER_LOCKED';
      return next(err);
    }

    if (innings !== currentInnings || over !== nextOver) {
      const err = new Error(`Predictions are only allowed for the next over (${nextOver})`);
      err.status = 400;
      err.code = 'INVALID_OVER';
      return next(err);
    }

    const prediction = await predictionStore.createPrediction({
      matchId: match._id,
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
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const leaderboard = await predictionStore.getLeaderboard(match._id);
    return res.json({ leaderboard });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.get('/:id/chat', async (req, res, next) => {
  try {
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const docs = await chatStore.getRecentMessages(match._id, 50);
    const messages = docs.map((m) => ({
      id: String(m._id),
      matchId: m.matchId,
      userId: m.userId,
      name: m.userName,
      userName: m.userName,
      text: m.text,
      createdAt: m.createdAt,
    }));

    return res.json({ messages });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/chat', requireAuth, chatRateLimiter, async (req, res, next) => {
  try {
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const sanitized = sanitizeChatText(req.body?.text);
    if (!sanitized) {
      const err = new Error('text is required');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      return next(err);
    }

    const mod = await moderateMessage(sanitized);
    if (!mod.allowed) {
      const err = new Error(mod.reason || 'Message rejected by moderation');
      err.status = 422;
      err.code = 'MODERATION_REJECTED';
      return next(err);
    }

    const message = await chatStore.addMessage({
      matchId: match._id,
      userId: req.user.id,
      userName: req.user.name,
      text: sanitized,
    });

    wsHub.publishChat(match._id, message);
    return res.status(201).json({ message });
  } catch (err) {
    return next(err);
  }
});

const ASK_SYSTEM_PROMPT =
  'Answer only from the provided data. Never invent numbers. If the data does not contain the answer, say you cannot answer.';

matchesRouter.post('/:id/ask', async (req, res, next) => {
  try {
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question) {
      const err = new Error('question is required');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      return next(err);
    }

    if (isOutOfScopeQuestion(question)) {
      return res.json({
        answer: 'I cannot answer that. I can only answer questions about this match using the live match data.',
      });
    }

    const balls = await matchStore.getAllBalls(match._id);
    const facts = computeMatchFacts(match, balls);

    try {
      const llmAnswer = await generateText({
        systemPrompt: ASK_SYSTEM_PROMPT,
        userPrompt: `Match data:\n${JSON.stringify(facts)}\n\nQuestion: ${question}`,
        timeoutMs: 4000,
        retries: 1,
      });

      if (areNumbersGrounded(llmAnswer, facts)) {
        return res.json({ answer: llmAnswer });
      }
      console.warn('[ask] LLM answer failed number-grounding check, using fallback:', llmAnswer);
    } catch (err) {
      // Fall back to deterministic fact-based answer on LLM failure/timeout.
      console.warn('[ask] LLM failed, using fallback:', err.message);
    }

    return res.json({ answer: buildDeterministicAnswer(facts, question) });
  } catch (err) {
    return next(err);
  }
});

matchesRouter.post('/:id/simulate', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const match = await matchStore.findMatchById(req.params.id);
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      err.code = 'MATCH_NOT_FOUND';
      return next(err);
    }

    const { action = 'step', intervalMs = 3000, count = 1 } = req.body || {};

    if (action === 'start') {
      startSimulator(match._id, Number(intervalMs) || 3000);
      return res.json({
        running: isSimulatorRunning(match._id),
        match: await matchStore.findMatchById(match._id),
      });
    }

    if (action === 'stop') {
      stopSimulator(match._id);
      return res.json({
        running: isSimulatorRunning(match._id),
        match: await matchStore.findMatchById(match._id),
      });
    }

    if (action === 'step') {
      const steps = Number.isInteger(count) && count >= 1 ? Math.min(count, 20) : 1;
      const balls = [];
      for (let i = 0; i < steps; i += 1) {
        const ball = await emitNextBall(match._id);
        if (ball) balls.push(ball);
      }

      const updatedMatch = await matchStore.findMatchById(match._id);
      const allBalls = await matchStore.getAllBalls(match._id);
      return res.status(201).json({
        running: isSimulatorRunning(match._id),
        match: {
          ...updatedMatch,
          scoreboard: computeScoreboard(allBalls, updatedMatch.currentInnings),
        },
        ball: balls[balls.length - 1] || null,
        balls,
      });
    }

    const err = new Error('action must be "start", "stop", or "step"');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    return next(err);
  } catch (err) {
    return next(err);
  }
});
