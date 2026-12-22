import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { matchesRouter } from './routes/matches.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        const err = new Error(`Origin ${origin} not allowed by CORS`);
        err.status = 403;
        err.code = 'CORS_FORBIDDEN';
        return callback(err);
      },
      credentials: true,
    })
  );

  app.use(express.json());
  app.use(requestLogger);

  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
