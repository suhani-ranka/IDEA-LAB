import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let memoryServer = null;

/**
 * Connects to MongoDB via MONGO_URI if available.
 * Falls back gracefully to an embedded MongoMemoryServer when no external mongod is running
 * and USE_MEMORY_DB_FALLBACK is enabled, keeping data stored in server/.mongo-data.
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dinezy';
  const allowFallback = process.env.USE_MEMORY_DB_FALLBACK !== 'false';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    console.log(`[DB] Connected to MongoDB at ${uri}`);
    return { mode: 'external', uri };
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }
    console.warn(`[DB] External MongoDB unavailable (${err.message}). Starting embedded MongoDB...`);
    const dbPath = path.resolve(__dirname, '../../.mongo-data');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }
    try {
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'dinezy',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });
    } catch {
      // Fallback to pure in-memory if wiredTiger lock/fs fails
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'dinezy' },
      });
    }
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`[DB] Connected to embedded MongoDB (${memUri})`);
    return { mode: 'embedded', uri: memUri };
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
