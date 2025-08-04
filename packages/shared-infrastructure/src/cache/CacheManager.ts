/**
 * Advanced Cache Manager for AI-BOS Platform
 *
 * Provides high-performance caching with Redis integration,
 * intelligent cache invalidation, and performance monitoring.
 */

import { createClient, RedisClientType } from 'redis';
import { z } from 'zod';

// Cache configuration schema
const CacheConfigSchema = z.object({
  redisUrl: z.string().url(),
  defaultTtl: z.number().min(1).max(86400).default(3600), // 1 hour default
  maxMemory: z.string().default('256mb'),
  enableCompression: z.boolean().default(true),
  enableMetrics: z.boolean().default(true),
});

export type CacheConfig = z.infer<typeof CacheConfigSchema>;

// Cache entry with metadata
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
}

// Cache statistics
interface CacheStats {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  hitRate: number;
  memoryUsage: string;
  totalKeys: number;
}

// Cache invalidation patterns
export type InvalidationPattern = string | RegExp;

/**
 * Advanced Cache Manager with Redis integration
 */
export class CacheManager {
  private redis!: RedisClientType;
  private config: CacheConfig;
  private stats: CacheStats;

  constructor(config: CacheConfig) {
    this.config = CacheConfigSchema.parse(config);
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      hitRate: 0,
      memoryUsage: '0',
      totalKeys: 0,
    };
    this.initializeRedis();
  }

  /**
   * Initialize Redis connection
   */
  private async initializeRedis(): Promise<void> {
    try {
      this.redis = createClient({
        url: this.config.redisUrl,
        socket: {
          connectTimeout: 10000,
        },
      });

      // Configure Redis for optimal performance
      await this.redis.connect();
      await this.redis.configSet('maxmemory', this.config.maxMemory);
      await this.redis.configSet('maxmemory-policy', 'allkeys-lru');

      // Set up event handlers
      this.redis.on('error', (error: Error) => {
        console.error('Redis connection error:', error);
      });

      this.redis.on('connect', () => {
        console.log('✅ Redis cache connected successfully');
      });

      // Start metrics collection if enabled
      if (this.config.enableMetrics) {
        this.startMetricsCollection();
      }
    } catch (error) {
      console.error('Failed to initialize Redis cache:', error);
      throw error;
    }
  }

  /**
   * Get value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const cached = await this.redis.get(key);

      if (cached) {
        this.stats.hits++;
        const entry: CacheEntry<T> = JSON.parse(cached);

        // Update access statistics
        entry.accessCount++;
        entry.lastAccessed = Date.now();

        // Check if entry is still valid
        if (this.isEntryValid(entry)) {
          // Update the entry with new access info
          await this.redis.setEx(key, entry.ttl, JSON.stringify(entry));
          return entry.data;
        } else {
          // Entry expired, remove it
          await this.delete(key);
          this.stats.misses++;
          return null;
        }
      } else {
        this.stats.misses++;
        return null;
      }
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      this.stats.misses++;
      return null;
    }
  }

  /**
   * Set value in cache
   */
  async set<T>(key: string, value: T, ttl: number = this.config.defaultTtl): Promise<void> {
    try {
      const entry: CacheEntry<T> = {
        data: value,
        timestamp: Date.now(),
        ttl,
        accessCount: 0,
        lastAccessed: Date.now(),
      };

      await this.redis.setEx(key, ttl, JSON.stringify(entry));
      this.stats.sets++;
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key: string): Promise<void> {
    try {
      await this.redis.del(key);
      this.stats.deletes++;
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Invalidate cache entries by pattern
   */
  async invalidate(pattern: InvalidationPattern): Promise<number> {
    try {
      let keys: string[];

      if (typeof pattern === 'string') {
        keys = await this.redis.keys(pattern);
      } else {
        // For regex patterns, get all keys and filter
        const allKeys = await this.redis.keys('*');
        keys = allKeys.filter((key: string) => pattern.test(key));
      }

      if (keys.length > 0) {
        const deleted = await this.redis.del(keys);
        this.stats.deletes += deleted;
        return deleted;
      }

      return 0;
    } catch (error) {
      console.error(`Cache invalidate error for pattern ${pattern}:`, error);
      throw error;
    }
  }

  /**
   * Get multiple values from cache
   */
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      const values = await this.redis.mGet(keys);
      return values.map((value: string | null, index: number) => {
        if (value) {
          this.stats.hits++;
          const entry: CacheEntry<T> = JSON.parse(value);
          if (this.isEntryValid(entry)) {
            return entry.data;
          } else {
            // Entry expired, remove it
            const key = keys[index];
            if (key) {
              this.delete(key);
            }
            this.stats.misses++;
            return null;
          }
        } else {
          this.stats.misses++;
          return null;
        }
      });
    } catch (error) {
      console.error('Cache mget error:', error);
      return keys.map(() => null);
    }
  }

  /**
   * Set multiple values in cache
   */
  async mset<T>(entries: Array<{ key: string; value: T; ttl?: number }>): Promise<void> {
    try {
      const pipeline = this.redis.multi();

      for (const { key, value, ttl } of entries) {
        const entry: CacheEntry<T> = {
          data: value,
          timestamp: Date.now(),
          ttl: ttl || this.config.defaultTtl,
          accessCount: 0,
          lastAccessed: Date.now(),
        };

        pipeline.setEx(key, entry.ttl, JSON.stringify(entry));
      }

      await pipeline.exec();
      this.stats.sets += entries.length;
    } catch (error) {
      console.error('Cache mset error:', error);
      throw error;
    }
  }

  /**
   * Check if cache entry is still valid
   */
  private isEntryValid<T>(entry: CacheEntry<T>): boolean {
    const now = Date.now();
    const age = now - entry.timestamp;
    return age < entry.ttl * 1000;
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<CacheStats> {
    try {
      // Update hit rate
      const totalRequests = this.stats.hits + this.stats.misses;
      this.stats.hitRate = totalRequests > 0 ? this.stats.hits / totalRequests : 0;

      // Get Redis memory info
      const info = await this.redis.info('memory');
      const memoryMatch = info.match(/used_memory_human:(\S+)/);
      this.stats.memoryUsage = memoryMatch ? memoryMatch[1] || '0' : '0';

      // Get total keys
      const dbSize = await this.redis.dbSize();
      this.stats.totalKeys = dbSize;

      return { ...this.stats };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return { ...this.stats };
    }
  }

  /**
   * Clear all cache entries
   */
  async clear(): Promise<void> {
    try {
      await this.redis.flushDb();
      this.stats.deletes += this.stats.totalKeys;
      this.stats.totalKeys = 0;
    } catch (error) {
      console.error('Cache clear error:', error);
      throw error;
    }
  }

  /**
   * Start metrics collection
   */
  private startMetricsCollection(): void {
    setInterval(async () => {
      try {
        const stats = await this.getStats();
        console.log('📊 Cache Stats:', {
          hitRate: `${(stats.hitRate * 100).toFixed(2)}%`,
          totalKeys: stats.totalKeys,
          memoryUsage: stats.memoryUsage,
        });
      } catch (error) {
        console.error('Error collecting cache metrics:', error);
      }
    }, 60000); // Collect metrics every minute
  }

  /**
   * Health check for cache
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch (error) {
      console.error('Cache health check failed:', error);
      return false;
    }
  }

  /**
   * Close Redis connection
   */
  async close(): Promise<void> {
    try {
      await this.redis.quit();
      console.log('✅ Redis cache connection closed');
    } catch (error) {
      console.error('Error closing Redis connection:', error);
    }
  }
}

/**
 * Cache manager singleton instance
 */
let cacheManagerInstance: CacheManager | null = null;

/**
 * Get or create cache manager instance
 */
export function getCacheManager(config?: CacheConfig): CacheManager {
  if (!cacheManagerInstance) {
    if (!config) {
      throw new Error('Cache configuration required for first initialization');
    }
    cacheManagerInstance = new CacheManager(config);
  }
  return cacheManagerInstance;
}

/**
 * Initialize cache manager with configuration
 */
export async function initializeCache(config: CacheConfig): Promise<CacheManager> {
  if (cacheManagerInstance) {
    await cacheManagerInstance.close();
  }
  cacheManagerInstance = new CacheManager(config);
  return cacheManagerInstance;
}
