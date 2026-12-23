import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ChatMessage } from '../models/ChatMessage.js';

const isMongoReady = () => mongoose.connection.readyState === 1;

const memoryMessages = [];

export function resetMemoryChat() {
  memoryMessages.length = 0;
}

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

export const chatStore = {
  async addMessage({ matchId, userId, userName, text }) {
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
    memoryMessages.push(msg);
    return msg;
  },

  async getRecentMessages(matchId, limit = 50) {
    if (isMongoReady()) {
      const docs = await ChatMessage.find({ matchId }).sort({ createdAt: -1 }).limit(limit);
      return docs.map(toPlain).reverse();
    }
    return memoryMessages.filter((m) => m.matchId === matchId).slice(-limit);
  },
};
