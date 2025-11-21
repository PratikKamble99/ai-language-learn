import Redis from 'ioredis';
export declare const redis: Redis;
export declare const testRedisConnection: () => Promise<boolean>;
export declare class RedisService {
    static set(key: string, value: any, ttlSeconds?: number): Promise<void>;
    static get<T>(key: string): Promise<T | null>;
    static del(key: string): Promise<void>;
    static invalidatePattern(pattern: string): Promise<void>;
    static getCacheStats(): Promise<any>;
}
export declare const CacheKeys: {
    user: (userId: number) => string;
    lessonContent: (lessonId: number) => string;
    lessonProgress: (userId: number, lessonId: number) => string;
    lessonSearch: (query: string, filters: string) => string;
    recommendations: (userId: number) => string;
    analytics: (userId: number, period: string) => string;
};
export default redis;
//# sourceMappingURL=redis.d.ts.map