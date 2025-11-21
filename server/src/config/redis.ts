import Redis from 'ioredis';
import { config } from 'dotenv';

config();

// Redis configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
};

// Create single Redis instance
export const redis = new Redis(redisConfig);

// Redis connection event handlers
redis.on('connect', () => {
  console.log('✅ Redis connected successfully');
});

redis.on('error', (error) => {
  console.error('❌ Redis connection error:', error);
});

redis.on('ready', () => {
  console.log('🚀 Redis is ready to accept commands');
});

redis.on('close', () => {
  console.log('⚠️ Redis connection closed');
});

// Test Redis connection
export const testRedisConnection = async (): Promise<boolean> => {
  try {
    await redis.ping();
    console.log('✅ Redis connection test successful');
    return true;
  } catch (error) {
    console.error('❌ Redis connection test failed:', error);
    return false;
  }
};

// Essential Redis utility functions
export class RedisService {
  // Cache with TTL
  static async set(key: string, value: any, ttlSeconds: number = 3600): Promise<void> {
    try {
      const serializedValue = JSON.stringify(value);
      await redis.setex(key, ttlSeconds, serializedValue);
    } catch (error) {
      console.error('Redis SET error:', error);
    }
  }

  // Get cached value
  static async get<T>(key: string): Promise<T | null> {
    try {
      const value = await redis.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Redis GET error:', error);
      return null;
    }
  }

  // Delete cache key
  static async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      console.error('Redis DEL error:', error);
    }
  }

  // Cache invalidation patterns
  static async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      console.error('Redis pattern invalidation error:', error);
    }
  }

  // Get cache statistics
  static async getCacheStats(): Promise<any> {
    try {
      const info = await redis.info('memory');
      return {
        memory: info,
        connected: redis.status === 'ready'
      };
    } catch (error) {
      console.error('Redis stats error:', error);
      return { connected: false };
    }
  }
}

// Essential cache key generators
export const CacheKeys = {
  user: (userId: number) => `user:${userId}`,
  lessonContent: (lessonId: number) => `lesson:${lessonId}:content`,
  lessonProgress: (userId: number, lessonId: number) => `progress:${userId}:${lessonId}`,
  lessonSearch: (query: string, filters: string) => `search:lessons:${query}:${filters}`,
  recommendations: (userId: number) => `recommendations:${userId}`,
  analytics: (userId: number, period: string) => `analytics:${userId}:${period}`,
};

export default redis;