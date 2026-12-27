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
    venue: {
      type: String,
      default: '',
    },
    format: {
      type: String,
      default: 'T20',
    },
    startTime: {
      type: String,
      default: '',
    },
    resultText: {
      type: String,
      default: '',
    },
    currentInnings: {
      type: Number,
      default: 1,
    },
    inningsSummaries: {
      type: [
        new mongoose.Schema(
          {
            innings: { type: Number, required: true },
            totalRuns: { type: Number, required: true },
            wickets: { type: Number, required: true },
            overs: { type: String, required: true },
            runRate: { type: Number, required: true },
            highlights: { type: [String], required: true },
            createdAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export const Match = mongoose.model('Match', matchSchema);
