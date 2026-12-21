import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    // String identifier such as "demo" or "ind-aus-2026" used in /api/matches/:id
    matchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true },
    teams: {
      home: { type: String, required: true },
      away: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'completed'],
      default: 'live',
    },
    currentInnings: { type: Number, default: 1 },
    battingTeam: { type: String, default: '' },
    bowlingTeam: { type: String, default: '' },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    overs: { type: Number, default: 0 },
    ballsInCurrentOver: { type: Number, default: 0 },
    target: { type: Number, default: null },
    // Monotonically increasing sequence number for ball-by-ball streaming
    lastSeq: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Match = mongoose.model('Match', matchSchema);
