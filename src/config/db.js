import mongoose from 'mongoose';

/**
 * Connect to MongoDB Atlas using Mongoose.
 * Returns true if connected, false if no URI is configured (in-memory fallback mode).
 */
export async function connectDB(uri) {
  if (!uri) {
    return false;
  }

  // Avoid opening duplicate connections if already connected.
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return true;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
