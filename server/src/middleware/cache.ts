import { Request, Response, NextFunction } from 'express';
import { RedisService, CacheKeys } from '../config/redis';
import { AuthenticatedRequest } from '../types';

// Cache middleware options
interface CacheOptions {
  ttl?: number;
  keyGenerator?: (req: Request) => string;
}

// Simple cache middleware
export const cache = (options: CacheOptions = {}) => {
  const { ttl = 300, keyGenerator } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Generate cache key
    const cacheKey = keyGenerator ? keyGenerator(req) : generateDefaultCacheKey(req);

    try {
      // Try to get cached response
      const cachedResponse = await RedisService.get(cacheKey);
      
      if (cachedResponse) {
        console.log(`🎯 Cache HIT for key: ${cacheKey}`);
        return res.json(cachedResponse);
      }

      console.log(`❌ Cache MISS for key: ${cacheKey}`);

      // Store original res.json method
      const originalJson = res.json.bind(res);

      // Override res.json to cache the response
      res.json = function(data: any) {
        // Cache successful responses only
        if (res.statusCode >= 200 && res.statusCode < 300) {
          RedisService.set(cacheKey, data, ttl).catch(error => {
            console.error('Failed to cache response:', error);
          });
        }
        
        return originalJson(data);
      };

      return next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      return next();
    }
  };
};

// Generate default cache key from request
function generateDefaultCacheKey(req: Request): string {
  const { method, originalUrl, query } = req;
  const userId = (req as AuthenticatedRequest).user?.id || 'anonymous';
  
  const queryString = Object.keys(query)
    .sort()
    .map(key => `${key}=${query[key]}`)
    .join('&');
    
  return `${method}:${originalUrl}:${userId}:${queryString}`;
}

// Essential cache middlewares

// Lesson content cache
export const lessonContentCache = (ttl: number = 3600) => cache({
  ttl,
  keyGenerator: (req) => {
    const lessonId = parseInt(req.params.lessonId);
    return CacheKeys.lessonContent(lessonId);
  }
});

// Search results cache
export const searchCache = (ttl: number = 1800) => cache({
  ttl,
  keyGenerator: (req) => {
    const query = req.query.search as string || '';
    const filters = JSON.stringify({
      category: req.query.category,
      difficulty: req.query.difficulty,
    });
    return CacheKeys.lessonSearch(query, filters);
  }
});

// Simple cache invalidation helpers
export class CacheInvalidation {
  // Invalidate lesson-related caches
  static async invalidateLessonCache(lessonId: number): Promise<void> {
    await RedisService.del(CacheKeys.lessonContent(lessonId));
    await RedisService.invalidatePattern('search:lessons:*');
  }

  // Invalidate search caches
  static async invalidateSearchCache(): Promise<void> {
    await RedisService.invalidatePattern('search:lessons:*');
  }
}

// Cache statistics middleware
export const cacheStats = async (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/cache-stats' && req.method === 'GET') {
    try {
      const stats = await RedisService.getCacheStats();
      return res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Failed to get cache statistics'
      });
    }
  }
  return next();
};

export default cache;