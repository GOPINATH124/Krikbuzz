import mongoose from 'mongoose';

const extrasSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['wide', 'no-ball', 'bye', 'leg-bye'],
      required: true,
    },
    runs: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const wicketSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      required: true,
    },
    playerOut: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },
    seq: {
      type: Number,
      required: true,
    },
    innings: {
      type: Number,
      required: true,
      default: 1,
    },
    over: {
      type: Number,
      required: true,
      min: 0,
    },
    ballInOver: {
      type: Number,
      required: true,
      min: 1,
    },
    runs: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    extras: {
      type: extrasSchema,
      default: null,
    },
    wicket: {
      type: wicketSchema,
      default: null,
    },
    batter: {
      type: String,
      required: true,
    },
    bowler: {
      type: String,
      required: true,
    },
    commentary: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.model('Ball', ballSchema);
