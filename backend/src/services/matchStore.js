import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { Counter } from '../models/Counter.js';

const isMongoReady = () => mongoose.connection.readyState === 1;

const memory = {
  matches: [],
  balls: [],
  counters: new Map(),
};

export function resetMemoryMatches() {
  memory.matches.length = 0;
  memory.balls.length = 0;
  memory.counters.clear();
}

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

export const matchStore = {
  async ensureDemoMatch() {
    const demoData = {
      _id: 'demo',
      title: 'India vs Australia - Demo T20',
      teams: { home: 'India', away: 'Australia' },
      status: 'live',
      venue: 'Wankhede Arena, Mumbai',
      format: 'T20',
      startTime: new Date().toISOString(),
      currentInnings: 1,
      inningsSummaries: [],
    };

    if (isMongoReady()) {
      const doc = await Match.findByIdAndUpdate(
        'demo',
        { $setOnInsert: demoData },
        { upsert: true, new: true }
      );
      return toPlain(doc);
    }

    let existing = memory.matches.find((m) => m._id === 'demo');
    if (!existing) {
      existing = { ...demoData, createdAt: new Date() };
      memory.matches.push(existing);
    }
    return existing;
  },

  async seedSampleMatches() {
    const samples = [
      {
        _id: 'up-1',
        title: 'England vs South Africa - 3rd T20I',
        teams: { home: 'England', away: 'South Africa' },
        status: 'upcoming',
        venue: 'The Oval, London',
        format: 'T20I',
        startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        currentInnings: 1,
      },
      {
        _id: 'up-2',
        title: 'New Zealand vs Pakistan - 2nd ODI',
        teams: { home: 'New Zealand', away: 'Pakistan' },
        status: 'upcoming',
        venue: 'Eden Park, Auckland',
        format: 'ODI',
        startTime: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        currentInnings: 1,
      },
      {
        _id: 'up-3',
        title: 'Sri Lanka vs West Indies - 1st T20I',
        teams: { home: 'Sri Lanka', away: 'West Indies' },
        status: 'upcoming',
        venue: 'R. Premadasa Stadium, Colombo',
        format: 'T20I',
        startTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        currentInnings: 1,
      },
      {
        _id: 'comp-1',
        title: 'India vs England - 1st T20I',
        teams: { home: 'India', away: 'England' },
        status: 'completed',
        venue: 'Eden Gardens, Kolkata',
        format: 'T20I',
        startTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        resultText: 'India won by 18 runs',
        currentInnings: 2,
      },
      {
        _id: 'comp-2',
        title: 'Australia vs South Africa - 2nd T20I',
        teams: { home: 'Australia', away: 'South Africa' },
        status: 'completed',
        venue: 'MCG, Melbourne',
        format: 'T20I',
        startTime: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        resultText: 'Australia won by 5 wickets',
        currentInnings: 2,
      },
      {
        _id: 'comp-3',
        title: 'Pakistan vs Sri Lanka - 3rd ODI',
        teams: { home: 'Pakistan', away: 'Sri Lanka' },
        status: 'completed',
        venue: 'Gaddafi Stadium, Lahore',
        format: 'ODI',
        startTime: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
        resultText: 'Pakistan won by 24 runs',
        currentInnings: 2,
      },
    ];

    for (const data of samples) {
      if (isMongoReady()) {
        await Match.findByIdAndUpdate(
          data._id,
          { $setOnInsert: data },
          { upsert: true }
        );
      } else if (!memory.matches.some((m) => m._id === data._id)) {
        memory.matches.push({ ...data, createdAt: new Date() });
      }
    }
  },

  async listMatches() {
    if (isMongoReady()) {
      return (await Match.find().sort({ createdAt: 1 })).map(toPlain);
    }
    return [...memory.matches];
  },

  async findMatchById(id) {
    if (isMongoReady()) {
      return toPlain(await Match.findById(id));
    }
    return memory.matches.find((m) => m._id === id) || null;
  },

  /**
   * Atomically increment and return the next sequence number for a match.
   * Uses Counter.findOneAndUpdate with $inc (never count() + 1).
   */
  async nextSeq(matchId) {
    if (isMongoReady()) {
      const counter = await Counter.findOneAndUpdate(
        { _id: matchId },
        { $inc: { seq: 1 } },
        { upsert: true, new: true }
      );
      return counter.seq;
    }

    const next = (memory.counters.get(matchId) || 0) + 1;
    memory.counters.set(matchId, next);
    return next;
  },

  async addBall(matchId, ballInput) {
    const seq = await this.nextSeq(matchId);
    const payload = {
      matchId,
      seq,
      innings: ballInput.innings ?? 1,
      over: ballInput.over ?? 0,
      ballInOver: ballInput.ballInOver ?? 1,
      runs: ballInput.runs ?? 0,
      extras: ballInput.extras ?? null,
      wicket: ballInput.wicket ?? null,
      batter: ballInput.batter || 'Batter',
      bowler: ballInput.bowler || 'Bowler',
      commentary: ballInput.commentary || '',
    };

    if (isMongoReady()) {
      const doc = await Ball.create(payload);
      return toPlain(doc);
    }

    const ball = { _id: crypto.randomUUID(), ...payload, createdAt: new Date() };
    memory.balls.push(ball);
    return ball;
  },

  async getBallsSince(matchId, sinceSeq = 0) {
    if (isMongoReady()) {
      return (await Ball.find({ matchId, seq: { $gt: sinceSeq } }).sort({ seq: 1 })).map(toPlain);
    }
    return memory.balls
      .filter((b) => b.matchId === matchId && b.seq > sinceSeq)
      .sort((a, b) => a.seq - b.seq);
  },

  async getAllBalls(matchId) {
    return this.getBallsSince(matchId, 0);
  },

  async getInningsBalls(matchId, innings) {
    if (isMongoReady()) {
      return (await Ball.find({ matchId, innings }).sort({ seq: 1 })).map(toPlain);
    }
    return memory.balls
      .filter((b) => b.matchId === matchId && b.innings === innings)
      .sort((a, b) => a.seq - b.seq);
  },

  async getLastBall(matchId) {
    if (isMongoReady()) {
      return toPlain(await Ball.findOne({ matchId }).sort({ seq: -1 }));
    }
    const list = memory.balls.filter((b) => b.matchId === matchId);
    return list.length ? list[list.length - 1] : null;
  },

  async updateMatch(id, updates) {
    if (isMongoReady()) {
      return toPlain(await Match.findByIdAndUpdate(id, { $set: updates }, { new: true }));
    }
    const match = memory.matches.find((m) => m._id === id);
    if (!match) return null;
    Object.assign(match, updates);
    return match;
  },

  // Clear match balls on loop reset while preserving the Counter seq so seq never resets.
  async clearMatchBalls(matchId) {
    if (isMongoReady()) {
      await Ball.deleteMany({ matchId });
      return;
    }
    memory.balls = memory.balls.filter((b) => b.matchId !== matchId);
  },

  async updateBallCommentary(matchId, seq, commentary) {
    if (isMongoReady()) {
      await Ball.updateOne({ matchId, seq }, { $set: { commentary } });
      return;
    }
    const ball = memory.balls.find((b) => b.matchId === matchId && b.seq === seq);
    if (ball) ball.commentary = commentary;
  },

  async saveInningsSummary(matchId, summary) {
    if (isMongoReady()) {
      await Match.updateOne(
        { _id: matchId },
        { $push: { inningsSummaries: summary } }
      );
      return summary;
    }
    const match = memory.matches.find((m) => m._id === matchId);
    if (match) {
      if (!Array.isArray(match.inningsSummaries)) match.inningsSummaries = [];
      match.inningsSummaries.push(summary);
    }
    return summary;
  },
};
