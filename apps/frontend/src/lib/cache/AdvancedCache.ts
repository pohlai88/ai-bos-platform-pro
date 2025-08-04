/**
 * 🚀 Advanced Caching System for AI-BOS Platform
 *
 * Multi-layer caching with intelligent invalidation and optimization
 */

import { performanceMonitor } from '../performance/PerformanceMonitor';
import { logger } from '@ai-bos/logger';

export interface CacheConfig {
  ttl: number; // Time to live in milliseconds
  maxSize: number; // Maximum number of items
  priority: 'low' | 'medium' | 'high';
  persistent: boolean; // Whether to persist to localStorage
}

export interface CacheEntry<T = any> {
  data: T;
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
  size: number;
  tags: string[];
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalSize: number;
  itemCount: number;
  evictions: number;
}

export class AdvancedCache<T = any> {
  private readonly cache = new Map<string, CacheEntry<T>>();
  private readonly config: CacheConfig;
  private readonly stats: CacheStats;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      ttl: 30 * 60 * 1000, // 30 minutes
      maxSize: 1000,
      priority: 'medium',
      persistent: false,
      ...config,
    };

    this.stats = {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalSize: 0,
      itemCount: 0,
      evictions: 0,
    };

    this.startCleanup();
    this.loadPersistentData();
  }

  /**
   * Get item from cache
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      this.updateStats();
      return null;
    }

    // Check if expired
    if (Date.now() - entry.timestamp > this.config.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.updateStats();
      return null;
    }

    // Update access info
    entry.accessCount++;
    entry.lastAccessed = Date.now();

    this.stats.hits++;
    this.updateStats();

    // Record cache hit for performance monitoring
    performanceMonitor.recordCacheHit(key);

    return entry.data;
  }

  /**
   * Set item in cache
   */
  set(key: string, data: T, tags: string[] = []): void {
    const size = this.calculateSize(data);

    // Check if we need to evict items
    if (this.cache.size >= this.config.maxSize) {
      this.evictItems();
    }

    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      accessCount: 1,
      lastAccessed: Date.now(),
      size,
      tags,
    };

    this.cache.set(key, entry);
    this.stats.totalSize += size;
    this.stats.itemCount = this.cache.size;

    this.updateStats();
    this.savePersistentData();
  }

  /**
   * Check if key exists in cache
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    // Check if expired
    if (Date.now() - entry.timestamp > this.config.ttl) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Delete item from cache
   */
  delete(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    this.stats.totalSize -= entry.size;
    this.stats.itemCount = this.cache.size - 1;
    this.cache.delete(key);

    this.updateStats();
    this.savePersistentData();

    return true;
  }

  /**
   * Clear all items from cache
   */
  clear(): void {
    this.cache.clear();
    this.stats.totalSize = 0;
    this.stats.itemCount = 0;
    this.updateStats();
    this.savePersistentData();
  }

  /**
   * Invalidate items by tags
   */
  invalidateByTags(tags: string[]): number {
    let invalidated = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (tags.some((tag) => entry.tags.includes(tag))) {
        this.delete(key);
        invalidated++;
      }
    }

    return invalidated;
  }

  /**
   * Invalidate items by pattern
   */
  invalidateByPattern(pattern: RegExp): number {
    let invalidated = 0;

    for (const key of this.cache.keys()) {
      if (pattern.test(key)) {
        this.delete(key);
        invalidated++;
      }
    }

    return invalidated;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Get cache keys
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Warm up cache with data
   */
  warmup(data: Record<string, T>): void {
    for (const [key, value] of Object.entries(data)) {
      this.set(key, value);
    }
  }

  /**
   * Export cache data
   */
  export(): Record<string, CacheEntry<T>> {
    const data: Record<string, CacheEntry<T>> = {};

    for (const [key, entry] of this.cache.entries()) {
      // Only export non-expired entries
      if (Date.now() - entry.timestamp <= this.config.ttl) {
        data[key] = entry;
      }
    }

    return data;
  }

  /**
   * Import cache data
   */
  import(data: Record<string, CacheEntry<T>>): void {
    this.clear();

    for (const [key, entry] of Object.entries(data)) {
      // Only import non-expired entries
      if (Date.now() - entry.timestamp <= this.config.ttl) {
        this.cache.set(key, entry);
        this.stats.totalSize += entry.size;
      }
    }

    this.stats.itemCount = this.cache.size;
    this.updateStats();
  }

  /**
   * Get memory usage
   */
  getMemoryUsage(): number {
    return this.stats.totalSize;
  }

  /**
   * Optimize cache (remove least used items)
   */
  optimize(): void {
    const entries = Array.from(this.cache.entries());

    // Sort by access count and last accessed time
    entries.sort((a, b): number => {
      const aScore = a[1].accessCount * (Date.now() - a[1].lastAccessed);
      const bScore = b[1].accessCount * (Date.now() - b[1].lastAccessed);
      return aScore - bScore;
    });

    // Remove bottom 20% of items
    const toRemove = Math.floor(entries.length * 0.2);

    for (let i = 0; i < toRemove; i++) {
      const entry = entries[i];
      if (entry) {
        const [key] = entry;
        this.delete(key);
        this.stats.evictions++;
      }
    }
  }

  private evictItems(): void {
    const entries = Array.from(this.cache.entries());

    // Sort by priority and access patterns
    entries.sort((a, b): number => {
      const aScore = this.calculateEvictionScore(a[1]);
      const bScore = this.calculateEvictionScore(b[1]);
      return aScore - bScore;
    });

    // Remove oldest/lowest priority items
    const toRemove = Math.floor(this.config.maxSize * 0.1); // Remove 10%

    for (let i = 0; i < toRemove && i < entries.length; i++) {
      const entry = entries[i];
      if (entry) {
        const [key] = entry;
        this.delete(key);
        this.stats.evictions++;
      }
    }
  }

  private evictLRU(): void {
    const entries = Array.from(this.cache.entries());

    // Sort by access frequency and recency
    entries.sort((a, b): number => {
      const aScore = a[1].accessCount * (Date.now() - a[1].lastAccessed);
      const bScore = b[1].accessCount * (Date.now() - b[1].lastAccessed);
      return aScore - bScore;
    });

    // Remove 20% of entries
    const toRemove = Math.floor(entries.length * 0.2);

    for (let i = 0; i < toRemove; i++) {
      const entry = entries[i];
      if (entry) {
        const [key] = entry;
        this.cache.delete(key);
      }
    }
  }

  private evictByScore(): void {
    const entries = Array.from(this.cache.entries());

    // Sort by eviction score
    entries.sort((a, b): number => {
      const aScore = this.calculateEvictionScore(a[1]);
      const bScore = this.calculateEvictionScore(b[1]);
      return aScore - bScore;
    });

    // Remove 10% of entries
    const toRemove = Math.floor(this.config.maxSize * 0.1); // Remove 10%

    for (let i = 0; i < toRemove && i < entries.length; i++) {
      const entry = entries[i];
      if (entry) {
        const [key] = entry;
        this.cache.delete(key);
      }
    }
  }

  private calculateEvictionScore(entry: CacheEntry<T>): number {
    const age = Date.now() - entry.timestamp;
    const accessFrequency = entry.accessCount / Math.max(age, 1);
    const recency = Date.now() - entry.lastAccessed;

    // Higher score = more likely to be evicted
    return age * 0.4 + recency * 0.3 - accessFrequency * 0.3;
  }

  private calculateSize(data: T): number {
    try {
      const json = JSON.stringify(data);
      return new Blob([json]).size;
    } catch {
      return 1024; // Default size if serialization fails
    }
  }

  private updateStats(): void {
    const total = this.stats.hits + this.stats.misses;
    this.stats.hitRate = total > 0 ? this.stats.hits / total : 0;
  }

  private startCleanup(): void {
    this.cleanupInterval = setInterval((): void => {
      this.cleanup();
    }, 60000); // Cleanup every minute
  }

  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.config.ttl) {
        this.cache.delete(key);
        this.stats.totalSize -= entry.size;
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.stats.itemCount = this.cache.size;
      this.updateStats();
      this.savePersistentData();
    }
  }

  private cleanupExpired(): void {
    const now = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.config.ttl) {
        this.cache.delete(key);
      }
    }
  }

  private persistToStorage(): void {
    if (!this.config.persistent || typeof window === 'undefined') return;

    try {
      const data = this.export();
      localStorage.setItem(`cache_${this.config.priority}`, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to persist cache to localStorage:', error);
    }
  }

  private loadFromStorage(): void {
    if (!this.config.persistent || typeof window === 'undefined') return;

    try {
      const data = localStorage.getItem(`cache_${this.config.priority}`);
      if (data) {
        const parsed = JSON.parse(data);
        this.import(parsed);
      }
    } catch (error) {
      console.error('Failed to load cache from localStorage:', error);
    }
  }

  private savePersistentData(): void {
    if (!this.config.persistent || typeof window === 'undefined') return;

    try {
      const data = this.export();
      localStorage.setItem(`cache_${this.config.priority}`, JSON.stringify(data));
    } catch (error) {
      logger.warn('Failed to save cache data:', error);
    }
  }

  private loadPersistentData(): void {
    if (!this.config.persistent || typeof window === 'undefined') return;

    try {
      const data = localStorage.getItem(`cache_${this.config.priority}`);
      if (data) {
        const parsed = JSON.parse(data);
        this.import(parsed);
      }
    } catch (error) {
      logger.warn('Failed to load cache data:', error);
    }
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.clear();
  }
}

// Specialized cache instances
export const _manifestCache = new AdvancedCache({
  ttl: 60 * 60 * 1000, // 1 hour
  maxSize: 100,
  priority: 'high',
  persistent: true,
});

export const _apiCache = new AdvancedCache({
  ttl: 5 * 60 * 1000, // 5 minutes
  maxSize: 500,
  priority: 'medium',
  persistent: false,
});

export const _componentCache = new AdvancedCache({
  ttl: 30 * 60 * 1000, // 30 minutes
  maxSize: 200,
  priority: 'medium',
  persistent: true,
});

export const _dataCache = new AdvancedCache({
  ttl: 15 * 60 * 1000, // 15 minutes
  maxSize: 1000,
  priority: 'low',
  persistent: false,
});
declare global {
  var setTimeout: typeof globalThis.setTimeout;
  var clearTimeout: typeof globalThis.clearTimeout;
  var setInterval: typeof globalThis.setInterval;
  var clearInterval: typeof globalThis.clearInterval;
  var console: typeof globalThis.console;
  var process: typeof globalThis.process;
  var Buffer: typeof globalThis.Buffer;
  var __dirname: string;
  var __filename: string;
  var require: NodeRequire;
  var module: NodeModule;
  var exports: unknown;
  var global: typeof globalThis;
  var NodeJS: typeof globalThis.NodeJS;
}

export { };
