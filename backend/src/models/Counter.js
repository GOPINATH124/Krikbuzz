import mongoose from 'mongoose';

// Atomic sequence counter per matchId (updated via findOneAndUpdate + $inc).
const counterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { versionKey: false }
);

export const Counter = mongoose.model('Counter', counterSchema);
