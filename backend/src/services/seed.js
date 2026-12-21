import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { userStore } from './userStore.js';

async function ensureUser({ email, password, name, role }) {
  if (!email || !password) return null;
  const existing = await userStore.findByEmail(email);
  if (existing) return existing;

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await userStore.create({ email, passwordHash, name, role });
  console.log(`[seed] Created ${role} account: ${created.email}`);
  return created;
}

/**
 * Seed default admin (from ADMIN_EMAIL/ADMIN_PASSWORD) and test fan account on startup.
 */
export async function seedUsers() {
  await ensureUser({
    email: env.adminEmail,
    password: env.adminPassword,
    name: 'Admin',
    role: 'admin',
  });

  await ensureUser({
    email: env.fanEmail,
    password: env.fanPassword,
    name: 'Test Fan',
    role: 'fan',
  });
}
