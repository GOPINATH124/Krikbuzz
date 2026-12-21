import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.js';

const isMongoReady = () => mongoose.connection.readyState === 1;

// In-memory fallback used when running tests without a live MongoDB instance.
const memoryUsers = [];

export function resetMemoryUsers() {
  memoryUsers.length = 0;
}

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

export const userStore = {
  async findByEmail(email) {
    const normalized = email.toLowerCase().trim();
    if (isMongoReady()) {
      return toPlain(await User.findOne({ email: normalized }));
    }
    return memoryUsers.find((u) => u.email === normalized) || null;
  },

  async create({ email, passwordHash, name, role = 'fan' }) {
    const normalized = email.toLowerCase().trim();
    if (isMongoReady()) {
      const doc = await User.create({ email: normalized, passwordHash, name, role });
      return toPlain(doc);
    }

    const user = {
      _id: crypto.randomUUID(),
      email: normalized,
      passwordHash,
      name,
      role,
      createdAt: new Date(),
    };
    memoryUsers.push(user);
    return user;
  },
};
