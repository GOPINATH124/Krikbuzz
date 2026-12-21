import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { Prediction } from '../models/Prediction.js';
import { ChatMessage } from '../models/ChatMessage.js';

// Returns true when Mongoose has an active MongoDB connection.
const isMongoReady = () => mongoose.connection.readyState === 1;

// In-memory fallback used during tests or local runs without MONGODB_URI.
const memory = {
  users: [],
  matches: [],
  balls: [],
  predictions: [],
  chatMessages: [],
};

export function resetInMemoryStore() {
  memory.users.length = 0;
  memory.matches.length = 0;
  memory.balls.length = 0;
  memory.predictions.length = 0;
  memory.chatMessages.length = 0;
}

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

export const store = {
  // --- Users ---
  async findUserByEmail(email) {
    const normalized = email.toLowerCase().trim();
    if (isMongoReady()) {
      return toPlain(await User.findOne({ email: normalized }));
    }
    return memory.users.find((u) => u.email === normalized) || null;
  },

  async findUserById(id) {
    if (isMongoReady()) {
      return toPlain(await User.findById(id));
    }
    return memory.users.find((u) => String(u._id) === String(id)) || null;
  },

  async createUser({ email, passwordHash, name, role = 'user' }) {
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
    memory.users.push(user);
    return user;
  },

  // --- Matches ---
  async listMatches() {
    if (isMongoReady()) {
      return (await Match.find().sort({ createdAt: 1 })).map(toPlain);
    }
    return [...memory.matches];
  },

  async findMatchById(matchId) {
    if (isMongoReady()) {
      return toPlain(await Match.findOne({ matchId }));
    }
    return memory.matches.find((m) => m.matchId === matchId) || null;
  },

  async upsertMatch(matchData) {
    if (isMongoReady()) {
      const doc = await Match.findOneAndUpdate(
        { matchId: matchData.matchId },
        { $setOnInsert: matchData },
        { upsert: true, new: true }
      );
      return toPlain(doc);
    }
    let existing = memory.matches.find((m) => m.matchId === matchData.matchId);
    if (!existing) {
      existing = { ...matchData, createdAt: new Date() };
      memory.matches.push(existing);
    }
    return existing;
  },

  async updateMatch(matchId, updates) {
    if (isMongoReady()) {
      const doc = await Match.findOneAndUpdate(
        { matchId },
        { $set: updates },
        { new: true }
      );
      return toPlain(doc);
    }
    const idx = memory.matches.findIndex((m) => m.matchId === matchId);
    if (idx === -1) return null;
    memory.matches[idx] = { ...memory.matches[idx], ...updates };
    return memory.matches[idx];
  },

  // --- Balls ---
  async getBallsSince(matchId, sinceSeq = 0) {
    if (isMongoReady()) {
      return (await Ball.find({ matchId, seq: { $gt: sinceSeq } }).sort({ seq: 1 })).map(toPlain);
    }
    return memory.balls
      .filter((b) => b.matchId === matchId && b.seq > sinceSeq)
      .sort((a, b) => a.seq - b.seq);
  },

  async getRecentBalls(matchId, limit = 12) {
    if (isMongoReady()) {
      const docs = await Ball.find({ matchId }).sort({ seq: -1 }).limit(limit);
      return docs.map(toPlain).reverse();
    }
    return memory.balls
      .filter((b) => b.matchId === matchId)
      .sort((a, b) => a.seq - b.seq)
      .slice(-limit);
  },

  // Sum runs + extras for the most recent over's balls (safe across demo loops).
  async getOverRuns(matchId, innings, over) {
    let balls;
    if (isMongoReady()) {
      balls = (await Ball.find({ matchId, innings, over }).sort({ seq: -1 }).limit(6)).map(toPlain);
    } else {
      balls = memory.balls
        .filter((b) => b.matchId === matchId && b.innings === innings && b.over === over)
        .sort((a, b) => b.seq - a.seq)
        .slice(0, 6);
    }
    return balls.reduce((sum, b) => sum + (b.runs || 0) + (b.extras || 0), 0);
  },

  async addBall(ballData) {
    if (isMongoReady()) {
      const doc = await Ball.create(ballData);
      return toPlain(doc);
    }
    const ball = { _id: crypto.randomUUID(), ...ballData, createdAt: new Date() };
    memory.balls.push(ball);
    return ball;
  },

  // --- Predictions ---
  async upsertPrediction({ matchId, userId, userName, innings, over, bucket }) {
    if (isMongoReady()) {
      const doc = await Prediction.findOneAndUpdate(
        { matchId, userId, innings, over },
        { $set: { userName, bucket } },
        { upsert: true, new: true }
      );
      return toPlain(doc);
    }
    const existing = memory.predictions.find(
      (p) =>
        p.matchId === matchId &&
        p.userId === userId &&
        p.innings === innings &&
        p.over === over
    );
    if (existing) {
      existing.bucket = bucket;
      existing.userName = userName;
      return existing;
    }
    const pred = {
      _id: crypto.randomUUID(),
      matchId,
      userId,
      userName,
      innings,
      over,
      bucket,
      points: 0,
      settled: false,
      createdAt: new Date(),
    };
    memory.predictions.push(pred);
    return pred;
  },

  async getUnsettledPredictions(matchId, innings, over) {
    if (isMongoReady()) {
      return (await Prediction.find({ matchId, innings, over, settled: false })).map(toPlain);
    }
    return memory.predictions.filter(
      (p) => p.matchId === matchId && p.innings === innings && p.over === over && !p.settled
    );
  },

  async markPredictionSettled(id, points) {
    if (isMongoReady()) {
      await Prediction.findByIdAndUpdate(id, { $set: { settled: true, points } });
      return;
    }
    const pred = memory.predictions.find((p) => String(p._id) === String(id));
    if (pred) {
      pred.settled = true;
      pred.points = points;
    }
  },

  async getLeaderboard(matchId) {
    if (isMongoReady()) {
      return Prediction.aggregate([
        { $match: { matchId } },
        {
          $group: {
            _id: '$userId',
            userName: { $last: '$userName' },
            points: { $sum: '$points' },
            predictionsCount: { $sum: 1 },
          },
        },
        { $sort: { points: -1, predictionsCount: -1 } },
        { $limit: 50 },
        {
          $project: {
            _id: 0,
            userId: '$_id',
            name: '$userName',
            points: 1,
            predictionsCount: 1,
          },
        },
      ]);
    }

    const byUser = new Map();
    for (const pred of memory.predictions) {
      if (pred.matchId !== matchId) continue;
      const entry = byUser.get(pred.userId) || {
        userId: pred.userId,
        name: pred.userName,
        points: 0,
        predictionsCount: 0,
      };
      entry.points += pred.points;
      entry.predictionsCount += 1;
      byUser.set(pred.userId, entry);
    }
    return [...byUser.values()].sort(
      (a, b) => b.points - a.points || b.predictionsCount - a.predictionsCount
    );
  },

  // --- Chat ---
  async addChatMessage({ matchId, userId, userName, text }) {
    if (isMongoReady()) {
      const doc = await ChatMessage.create({ matchId, userId, userName, text });
      return toPlain(doc);
    }
    const msg = {
      _id: crypto.randomUUID(),
      matchId,
      userId,
      userName,
      text,
      createdAt: new Date(),
    };
    memory.chatMessages.push(msg);
    return msg;
  },

  async getRecentChatMessages(matchId, limit = 50) {
    if (isMongoReady()) {
      const docs = await ChatMessage.find({ matchId }).sort({ createdAt: -1 }).limit(limit);
      return docs.map(toPlain).reverse();
    }
    return memory.chatMessages
      .filter((m) => m.matchId === matchId)
      .slice(-limit);
  },
};
