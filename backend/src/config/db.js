import mongoose from 'mongoose';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Connect to MongoDB with exponential backoff retry.
 * Returns false if no URI is configured; throws if all retries fail.
 */
export async function connectWithRetry(
  uri,
  { maxRetries = 5, baseDelayMs = 1000 } = {}
) {
  if (!uri) {
    console.warn('[db] MONGODB_URI not set; skipping MongoDB connection');
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      console.log('[db] Connected to MongoDB');
      return true;
    } catch (err) {
      const isLast = attempt === maxRetries;
      console.error(`[db] Connection attempt ${attempt}/${maxRetries} failed: ${err.message}`);
      if (isLast) throw err;

      const delay = baseDelayMs * 2 ** (attempt - 1);
      await sleep(delay);
    }
  }

  return false;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[db] Disconnected from MongoDB');
  }
}
