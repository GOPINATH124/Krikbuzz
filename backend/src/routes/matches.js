import { Router } from 'express';
import { matchStore } from '../services/matchStore.js';
import { computeScoreboard } from '../utils/scoring.js';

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
