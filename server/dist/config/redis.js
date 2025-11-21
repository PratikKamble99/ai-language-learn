"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheKeys = exports.RedisService = exports.testRedisConnection = exports.redis = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)();
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0'),
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
};
exports.redis = new ioredis_1.default(redisConfig);
exports.redis.on('connect', () => {
    console.log('✅ Redis connected successfully');
});
exports.redis.on('error', (error) => {
    console.error('❌ Redis connection error:', error);
});
exports.redis.on('ready', () => {
    console.log('🚀 Redis is ready to accept commands');
});
exports.redis.on('close', () => {
    console.log('⚠️ Redis connection closed');
});
const testRedisConnection = async () => {
    try {
        await exports.redis.ping();
        console.log('✅ Redis connection test successful');
        return true;
    }
    catch (error) {
        console.error('❌ Redis connection test failed:', error);
        return false;
    }
};
exports.testRedisConnection = testRedisConnection;
class RedisService {
    static async set(key, value, ttlSeconds = 3600) {
        try {
            const serializedValue = JSON.stringify(value);
            await exports.redis.setex(key, ttlSeconds, serializedValue);
        }
        catch (error) {
            console.error('Redis SET error:', error);
        }
    }
    static async get(key) {
        try {
            const value = await exports.redis.get(key);
            return value ? JSON.parse(value) : null;
        }
        catch (error) {
            console.error('Redis GET error:', error);
            return null;
        }
    }
    static async del(key) {
        try {
            await exports.redis.del(key);
        }
        catch (error) {
            console.error('Redis DEL error:', error);
        }
    }
    static async invalidatePattern(pattern) {
        try {
            const keys = await exports.redis.keys(pattern);
            if (keys.length > 0) {
                await exports.redis.del(...keys);
            }
        }
        catch (error) {
            console.error('Redis pattern invalidation error:', error);
        }
    }
    static async getCacheStats() {
        try {
            const info = await exports.redis.info('memory');
            return {
                memory: info,
                connected: exports.redis.status === 'ready'
            };
        }
        catch (error) {
            console.error('Redis stats error:', error);
            return { connected: false };
        }
    }
}
exports.RedisService = RedisService;
exports.CacheKeys = {
    user: (userId) => `user:${userId}`,
    lessonContent: (lessonId) => `lesson:${lessonId}:content`,
    lessonProgress: (userId, lessonId) => `progress:${userId}:${lessonId}`,
    lessonSearch: (query, filters) => `search:lessons:${query}:${filters}`,
    recommendations: (userId) => `recommendations:${userId}`,
    analytics: (userId, period) => `analytics:${userId}:${period}`,
};
exports.default = exports.redis;
//# sourceMappingURL=redis.js.map