import { Router } from 'express';
import { matchStore } from '../services/matchStore.js';
import { computeScoreboard } from '../utils/scoring.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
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
