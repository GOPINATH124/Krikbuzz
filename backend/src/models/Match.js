import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      default: '',
    },
    teams: {
      home: { type: String, required: true },
      away: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'completed'],
      default: 'live',
    },
    currentInnings: {
      type: Number,
      default: 1,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export const Match = mongoose.model('Match', matchSchema);
