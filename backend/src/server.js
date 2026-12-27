import http from 'node:http';
import { env } from './config/env.js';
import { connectWithRetry, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedUsers } from './services/seed.js';
import { matchStore } from './services/matchStore.js';
import { startSimulator, stopAllSimulators } from './services/simulator.js';
import { wsHub } from './ws/hub.js';
import { redisPubSub } from './services/pubsub.js';

async function start() {
  await connectWithRetry(env.mongodbUri);
  await seedUsers();
  await matchStore.ensureDemoMatch();
  await matchStore.seedSampleMatches();

  const app = createApp();
  const server = http.createServer(app);
  wsHub.attach(server);
  await redisPubSub.init((matchId, payload) => wsHub.deliverRemoteEvent(matchId, payload));
  wsHub.setPubSub(redisPubSub);

  server.listen(env.port, () => {
    console.log(`[server] Listening on http://localhost:${env.port}`);
    startSimulator('demo', 3000);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    stopAllSimulators();
    wsHub.close();
    await redisPubSub.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[fatal] Startup failed:', err);
  process.exit(1);
});
