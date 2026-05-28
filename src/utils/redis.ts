import { createClient } from 'redis';

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

let isConnected = false;

redisClient.on('error', (err) => {
  console.error('Redis connection error:', err);
  isConnected = false;
});

redisClient.on('connect', () => {
  console.log('Connected to Redis');
  isConnected = true;
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (err) {
    console.log('Failed to connect to Redis. Running in degraded mode (no caching).');
  }
};

export const getCache = async (key: string): Promise<string | null> => {
  if (!isConnected) return null;
  try {
    return await redisClient.get(key);
  } catch (e) {
    return null;
  }
};

export const setCache = async (key: string, value: string, ttlSeconds: number = 3600): Promise<void> => {
  if (!isConnected) return;
  try {
    await redisClient.setEx(key, ttlSeconds, value);
  } catch (e) {}
};

export const invalidateCache = async (key: string): Promise<void> => {
  if (!isConnected) return;
  try {
    await redisClient.del(key);
  } catch (e) {}
};

export default redisClient;
