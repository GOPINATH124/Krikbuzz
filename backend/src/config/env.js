import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) =>
  (raw || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 4000,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (nodeEnv === 'test' ? 'test-jwt-secret-change-in-prod' : 'dev-jwt-secret-change-in-prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  fanEmail: process.env.FAN_EMAIL || 'fan@krikbuzz.local',
  fanPassword: process.env.FAN_PASSWORD || 'fan12345',
  llmProvider: process.env.LLM_PROVIDER || 'groq',
  llmApiKey: process.env.LLM_API_KEY || '',
  redisUrl: process.env.REDIS_URL || '',
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000'),
};
