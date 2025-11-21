"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheStats = exports.CacheInvalidation = exports.searchCache = exports.lessonContentCache = exports.cache = void 0;
const redis_1 = require("../config/redis");
const cache = (options = {}) => {
    const { ttl = 300, keyGenerator } = options;
    return async (req, res, next) => {
        if (req.method !== 'GET') {
            return next();
        }
        const cacheKey = keyGenerator ? keyGenerator(req) : generateDefaultCacheKey(req);
        try {
            const cachedResponse = await redis_1.RedisService.get(cacheKey);
            if (cachedResponse) {
                console.log(`🎯 Cache HIT for key: ${cacheKey}`);
                return res.json(cachedResponse);
            }
            console.log(`❌ Cache MISS for key: ${cacheKey}`);
            const originalJson = res.json.bind(res);
            res.json = function (data) {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    redis_1.RedisService.set(cacheKey, data, ttl).catch(error => {
                        console.error('Failed to cache response:', error);
                    });
                }
                return originalJson(data);
            };
            return next();
        }
        catch (error) {
            console.error('Cache middleware error:', error);
            return next();
        }
    };
};
exports.cache = cache;
function generateDefaultCacheKey(req) {
    const { method, originalUrl, query } = req;
    const userId = req.user?.id || 'anonymous';
    const queryString = Object.keys(query)
        .sort()
        .map(key => `${key}=${query[key]}`)
        .join('&');
    return `${method}:${originalUrl}:${userId}:${queryString}`;
}
const lessonContentCache = (ttl = 3600) => (0, exports.cache)({
    ttl,
    keyGenerator: (req) => {
        const lessonId = parseInt(req.params.lessonId);
        return redis_1.CacheKeys.lessonContent(lessonId);
    }
});
exports.lessonContentCache = lessonContentCache;
const searchCache = (ttl = 1800) => (0, exports.cache)({
    ttl,
    keyGenerator: (req) => {
        const query = req.query.search || '';
        const filters = JSON.stringify({
            category: req.query.category,
            difficulty: req.query.difficulty,
        });
        return redis_1.CacheKeys.lessonSearch(query, filters);
    }
});
exports.searchCache = searchCache;
class CacheInvalidation {
    static async invalidateLessonCache(lessonId) {
        await redis_1.RedisService.del(redis_1.CacheKeys.lessonContent(lessonId));
        await redis_1.RedisService.invalidatePattern('search:lessons:*');
    }
    static async invalidateSearchCache() {
        await redis_1.RedisService.invalidatePattern('search:lessons:*');
    }
}
exports.CacheInvalidation = CacheInvalidation;
const cacheStats = async (req, res, next) => {
    if (req.path === '/cache-stats' && req.method === 'GET') {
        try {
            const stats = await redis_1.RedisService.getCacheStats();
            return res.json({
                success: true,
                data: stats
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: 'Failed to get cache statistics'
            });
        }
    }
    return next();
};
exports.cacheStats = cacheStats;
exports.default = exports.cache;
//# sourceMappingURL=cache.js.map