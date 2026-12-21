import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    // Strictly increasing integer per match so clients can resume via ?since=<seq>
    seq: { type: Number, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    ballInOver: { type: Number, required: true },
    runs: { type: Number, required: true, default: 0 },
    extras: { type: Number, required: true, default: 0 },
    extraType: { type: String, default: null }, // e.g., 'wide', 'noball', null
    isWicket: { type: Boolean, default: false },
    batsman: { type: String, default: 'Batter' },
    bowler: { type: String, default: 'Bowler' },
    commentary: { type: String, default: '' },
    totalRuns: { type: Number, required: true },
    totalWickets: { type: Number, required: true },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.model('Ball', ballSchema);
