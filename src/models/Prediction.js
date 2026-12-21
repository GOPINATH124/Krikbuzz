import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    bucket: {
      type: String,
      enum: ['0-5', '6-10', '11+'],
      required: true,
    },
    points: { type: Number, default: 0 },
    settled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One prediction per user per (match, innings, over)
predictionSchema.index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });

export const Prediction = mongoose.model('Prediction', predictionSchema);
