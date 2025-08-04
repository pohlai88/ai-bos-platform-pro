import { createClient } from 'redis';
import { AuditLogger } from '@aibos/audit-logger';
// Logger removed - using console instead
import {
  RateLimitConfig,
  RateLimitInfo,
  RateLimitConfigSchema,
  RateLimitInfoSchema,
} from './types';

export class RateLimiter {
  private redis: ReturnType<typeof createClient>;
  private auditLogger: AuditLogger;
  // Logger removed - using console instead
  private configs: Map<string, RateLimitConfig> = new Map();

  constructor(redisUrl: string, auditLogger: AuditLogger) {
    this.redis = createClient({ url: redisUrl });
    this.auditLogger = auditLogger;
    // Logger initialization removed
    this.initializeRedis();
  }

  async initializeRedis(): Promise<void> {
    try {
      await this.redis.connect();
      console.log('RateLimiter: Redis connected');
    } catch (error) {
      console.error('RateLimiter: Failed to connect to Redis', { error });
      throw error;
    }
  }

  /**
   * Set rate limit configuration for a specific key
   */
  setConfig(key: string, config: RateLimitConfig): void {
    const validated = RateLimitConfigSchema.parse(config);
    this.configs.set(key, validated);
    console.log('Rate limit config set', { key, config: validated });
  }

  /**
   * Get rate limit configuration for a key
   */
  getConfig(key: string): RateLimitConfig | undefined {
    return this.configs.get(key);
  }

  /**
   * Check if a request is allowed and update the rate limit
   */
  async checkLimit(
    key: string,
    identifier: string,
    weight: number = 1
  ): Promise<{ allowed: boolean; info: RateLimitInfo }> {
    const config = this.configs.get(key);
    if (!config) {
      // No rate limiting configured for this key
      return {
        allowed: true,
        info: {
          limit: 0,
          current: 0,
          remaining: 0,
          resetTime: new Date(Date.now() + 60000),
        },
      };
    }

    const now = Date.now();
    const windowStart = now - config.windowMs;
    const redisKey = `rate_limit:${key}:${identifier}`;

    try {
      // Get current requests in the window
      const requests = await this.redis.zRangeByScore(redisKey, windowStart, '+inf');

      const currentWeight = requests.reduce((total, request) => {
        const parsed = JSON.parse(request);
        return total + (parsed.weight || 1);
      }, 0);

      const newWeight = currentWeight + weight;
      const allowed = newWeight <= config.maxRequests;

      if (allowed) {
        // Add the new request to the window
        await this.redis.zAdd(redisKey, {
          score: now,
          value: JSON.stringify({ weight, timestamp: now }),
        });

        // Set expiration to clean up old data
        await this.redis.expire(redisKey, Math.ceil(config.windowMs / 1000));
      }

      const resetTime = new Date(now + config.windowMs);
      const info: RateLimitInfo = {
        limit: config.maxRequests,
        current: newWeight,
        remaining: Math.max(0, config.maxRequests - newWeight),
        resetTime,
        retryAfter: allowed ? undefined : Math.ceil((resetTime.getTime() - now) / 1000),
      };

      // Log rate limit events
      if (!allowed) {
        await this.auditLogger.log('rate_limit_exceeded', {
          key,
          identifier,
          weight,
          limit: config.maxRequests,
          current: newWeight,
        });

        console.warn('Rate limit exceeded', {
          key,
          identifier,
          weight,
          limit: config.maxRequests,
          current: newWeight,
        });
      }

      return { allowed, info };
    } catch (error) {
      console.error('Rate limit check failed', { key, identifier, error });

      // On error, allow the request but log the issue
      return {
        allowed: true,
        info: {
          limit: config.maxRequests,
          current: 0,
          remaining: config.maxRequests,
          resetTime: new Date(now + config.windowMs),
        },
      };
    }
  }

  /**
   * Get current rate limit information without updating
   */
  async getLimitInfo(key: string, identifier: string): Promise<RateLimitInfo | null> {
    const config = this.configs.get(key);
    if (!config) {
      return null;
    }

    const now = Date.now();
    const windowStart = now - config.windowMs;
    const redisKey = `rate_limit:${key}:${identifier}`;

    try {
      const requests = await this.redis.zRangeByScore(redisKey, windowStart, '+inf');

      const currentWeight = requests.reduce((total, request) => {
        const parsed = JSON.parse(request);
        return total + (parsed.weight || 1);
      }, 0);

      return {
        limit: config.maxRequests,
        current: currentWeight,
        remaining: Math.max(0, config.maxRequests - currentWeight),
        resetTime: new Date(now + config.windowMs),
      };
    } catch (error) {
      console.error('Failed to get rate limit info', { key, identifier, error });
      return null;
    }
  }

  /**
   * Reset rate limit for a specific identifier
   */
  async resetLimit(key: string, identifier: string): Promise<void> {
    const redisKey = `rate_limit:${key}:${identifier}`;

    try {
      await this.redis.del(redisKey);
      console.log('Rate limit reset', { key, identifier });

      await this.auditLogger.log('rate_limit_reset', {
        key,
        identifier,
      });
    } catch (error) {
      console.error('Failed to reset rate limit', { key, identifier, error });
    }
  }

  /**
   * Get rate limit statistics for a key
   */
  async getStats(key: string): Promise<{
    totalIdentifiers: number;
    totalRequests: number;
    averageRequestsPerIdentifier: number;
    topIdentifiers: Array<{ identifier: string; requests: number }>;
  }> {
    try {
      const pattern = `rate_limit:${key}:*`;
      const keys = await this.redis.keys(pattern);

      const stats = {
        totalIdentifiers: keys.length,
        totalRequests: 0,
        averageRequestsPerIdentifier: 0,
        topIdentifiers: [] as Array<{ identifier: string; requests: number }>,
      };

      const identifierStats: Array<{ identifier: string; requests: number }> = [];

      for (const redisKey of keys) {
        const identifier = redisKey.split(':')[2];
        const requests = await this.redis.zCard(redisKey);

        stats.totalRequests += requests;
        identifierStats.push({ identifier, requests });
      }

      stats.averageRequestsPerIdentifier = keys.length > 0 ? stats.totalRequests / keys.length : 0;

      stats.topIdentifiers = identifierStats.sort((a, b) => b.requests - a.requests).slice(0, 10);

      return stats;
    } catch (error) {
      console.error('Failed to get rate limit stats', { key, error });
      return {
        totalIdentifiers: 0,
        totalRequests: 0,
        averageRequestsPerIdentifier: 0,
        topIdentifiers: [],
      };
    }
  }

  /**
   * Clean up expired rate limit data
   */
  async cleanup(): Promise<void> {
    try {
      const keys = await this.redis.keys('rate_limit:*');
      let cleanedCount = 0;

      for (const key of keys) {
        const config = this.configs.get(key.split(':')[1]);
        if (config) {
          const windowStart = Date.now() - config.windowMs;
          const removed = await this.redis.zRemRangeByScore(key, '-inf', windowStart);
          if (removed > 0) {
            cleanedCount += removed;
          }
        }
      }

      if (cleanedCount > 0) {
        console.log('Rate limit cleanup completed', { cleanedCount });
      }
    } catch (error) {
      console.error('Rate limit cleanup failed', { error });
    }
  }

  /**
   * Create a middleware function for Express.js
   */
  createMiddleware(
    key: string,
    identifierExtractor: (req: any) => string = (req) => req.ip,
    weightExtractor: (req: any) => number = () => 1
  ) {
    return async (req: any, res: any, next: any) => {
      const identifier = identifierExtractor(req);
      const weight = weightExtractor(req);

      const { allowed, info } = await this.checkLimit(key, identifier, weight);

      if (!allowed) {
        res.set({
          'X-RateLimit-Limit': info.limit.toString(),
          'X-RateLimit-Remaining': info.remaining.toString(),
          'X-RateLimit-Reset': info.resetTime.toISOString(),
          'Retry-After': info.retryAfter?.toString(),
        });

        return res.status(429).json({
          error: 'Rate limit exceeded',
          retryAfter: info.retryAfter,
        });
      }

      res.set({
        'X-RateLimit-Limit': info.limit.toString(),
        'X-RateLimit-Remaining': info.remaining.toString(),
        'X-RateLimit-Reset': info.resetTime.toISOString(),
      });

      next();
    };
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}
