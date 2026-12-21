import http from 'node:http';
import bcrypt from 'bcrypt';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { store } from './store/index.js';
import { wsHub } from './services/wsHub.js';
import { ensureDemoMatch, startDemoSimulator, stopDemoSimulator } from './services/simulator.js';

async function seedAdminIfConfigured() {
  if (!env.adminEmail || !env.adminPassword) return;
  const existing = await store.findUserByEmail(env.adminEmail);
  if (existing) return;

  const passwordHash = await bcrypt.hash(env.adminPassword, 10);
  await store.createUser({
    email: env.adminEmail,
    passwordHash,
    name: env.adminName,
    role: 'admin',
  });
  console.log(`[seed] Admin user created: ${env.adminEmail}`);
}

async function start() {
  const mongoConnected = await connectDB(env.mongodbUri);
  console.log(
    mongoConnected
      ? '[db] Connected to MongoDB Atlas'
      : '[db] MONGODB_URI not set; running with in-memory store'
  );

  await ensureDemoMatch();
  await seedAdminIfConfigured();

  const app = createApp();
  const server = http.createServer(app);
  wsHub.attach(server);

  server.listen(env.port, () => {
    console.log(`[server] Krikbuzz Live backend listening on http://localhost:${env.port}`);
    // Start the always-live demo match simulator (emits a ball every 2.5s).
    startDemoSimulator(2500);
  });

  const shutdown = async () => {
    stopDemoSimulator();
    wsHub.close();
    server.close();
    await disconnectDB();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[fatal] Failed to start server:', err);
  process.exit(1);
});
