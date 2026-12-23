import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Prediction } from '../models/Prediction.js';

const isMongoReady = () => mongoose.connection.readyState === 1;

const memoryPredictions = [];

export function resetMemoryPredictions() {
  memoryPredictions.length = 0;
}

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

function duplicatePredictionError() {
  const err = new Error('You have already predicted this over');
  err.status = 409;
  err.code = 'DUPLICATE_PREDICTION';
  return err;
}

export const predictionStore = {
  async createPrediction({ matchId, userId, userName, innings, over, bucket }) {
    if (isMongoReady()) {
      try {
        const doc = await Prediction.create({
          matchId,
          userId,
          userName,
          innings,
          over,
          bucket,
        });
        return toPlain(doc);
      } catch (err) {
        if (err.code === 11000) {
          throw duplicatePredictionError();
        }
        throw err;
      }
    }

    const exists = memoryPredictions.some(
      (p) =>
        p.matchId === matchId &&
        p.userId === userId &&
        p.innings === innings &&
        p.over === over
    );
    if (exists) {
      throw duplicatePredictionError();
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
      scored: false,
      createdAt: new Date(),
    };
    memoryPredictions.push(pred);
    return pred;
  },

  async getUnscoredForOver(matchId, innings, over) {
    if (isMongoReady()) {
      return (await Prediction.find({ matchId, innings, over, scored: false })).map(toPlain);
    }
    return memoryPredictions.filter(
      (p) => p.matchId === matchId && p.innings === innings && p.over === over && !p.scored
    );
  },

  // Atomically mark scored so a prediction is never scored twice.
  async markScored(id, points) {
    if (isMongoReady()) {
      const updated = await Prediction.findOneAndUpdate(
        { _id: id, scored: false },
        { $set: { scored: true, points } },
        { new: true }
      );
      return Boolean(updated);
    }

    const pred = memoryPredictions.find((p) => String(p._id) === String(id) && !p.scored);
    if (!pred) return false;
    pred.scored = true;
    pred.points = points;
    return true;
  },

  async getLeaderboard(matchId) {
    let rows;
    if (isMongoReady()) {
      rows = await Prediction.aggregate([
        { $match: { matchId } },
        {
          $group: {
            _id: '$userId',
            name: { $last: '$userName' },
            points: { $sum: '$points' },
          },
        },
        { $sort: { points: -1, _id: 1 } },
        { $limit: 50 },
        {
          $project: {
            _id: 0,
            userId: '$_id',
            name: 1,
            points: 1,
          },
        },
      ]);
    } else {
      const byUser = new Map();
      for (const pred of memoryPredictions) {
        if (pred.matchId !== matchId) continue;
        const entry = byUser.get(pred.userId) || {
          userId: pred.userId,
          name: pred.userName,
          points: 0,
        };
        entry.points += pred.points;
        byUser.set(pred.userId, entry);
      }
      // Consistent tie-breaking by userId ascending.
      rows = [...byUser.values()].sort(
        (a, b) => b.points - a.points || String(a.userId).localeCompare(String(b.userId))
      );
    }

    return rows.map((row, idx) => ({
      rank: idx + 1,
      userId: row.userId,
      name: row.name,
      points: row.points,
    }));
  },
};
