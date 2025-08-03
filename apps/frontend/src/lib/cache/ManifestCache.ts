/**
 * Advanced Manifest Caching System
 *
 * Provides intelligent caching for manifest components, data, and API responses.
 * Includes cache invalidation, TTL management, and performance optimization.
 */

export interface CacheEntry<T> {
    data: T;
    timestamp: number;
    ttl: number;
    accessCount: number;
    lastAccessed: number;
    tags: string[];
}

export interface CacheOptions {
    ttl?: number; // Time to live in milliseconds
    maxSize?: number; // Maximum number of entries
    tags?: string[]; // Tags for invalidation
    priority?: 'low' | 'normal' | 'high';
}

export interface CacheStats {
    hits: number;
    misses: number;
    size: number;
    maxSize: number;
    hitRate: number;
    averageAccessTime: number;
}

class ManifestCache {
    private cache = new Map<string, CacheEntry<any>>();
    private stats = {
        hits: 0,
        misses: 0,
        totalAccessTime: 0,
        accessCount: 0
    };
    private maxSize: number;
    private defaultTTL: number;

    constructor(maxSize: number = 1000, defaultTTL: number = 5 * 60 * 1000) { // 5 minutes default
        this.maxSize = maxSize;
        this.defaultTTL = defaultTTL;

        // Start cleanup interval
        this.startCleanupInterval();
    }

    /**
     * Set a value in the cache
     */
    set<T>(key: string, data: T, options: CacheOptions = {}): void {
        const startTime = performance.now();

        // Check if cache is full and evict if necessary
        if (this.cache.size >= this.maxSize) {
            this.evictLeastUsed();
        }

        const entry: CacheEntry<T> = {
            data,
            timestamp: Date.now(),
            ttl: options.ttl || this.defaultTTL,
            accessCount: 0,
            lastAccessed: Date.now(),
            tags: options.tags || []
        };

        this.cache.set(key, entry);

        // Update stats
        this.stats.totalAccessTime += performance.now() - startTime;
        this.stats.accessCount++;
    }

    /**
     * Get a value from the cache
     */
    get<T>(key: string): T | null {
        const startTime = performance.now();

        const entry = this.cache.get(key);

        if (!entry) {
            this.stats.misses++;
            return null;
        }

        // Check if entry has expired
        if (this.isExpired(entry)) {
            this.cache.delete(key);
            this.stats.misses++;
            return null;
        }

        // Update access statistics
        entry.accessCount++;
        entry.lastAccessed = Date.now();

        this.stats.hits++;
        this.stats.totalAccessTime += performance.now() - startTime;
        this.stats.accessCount++;

        return entry.data;
    }

    /**
     * Check if a key exists and is not expired
     */
    has(key: string): boolean {
        const entry = this.cache.get(key);
        return entry !== undefined && !this.isExpired(entry);
    }

    /**
     * Delete a specific key from the cache
     */
    delete(key: string): boolean {
        return this.cache.delete(key);
    }

    /**
     * Clear all entries from the cache
     */
    clear(): void {
        this.cache.clear();
        this.resetStats();
    }

    /**
     * Invalidate entries by tags
     */
    invalidateByTags(tags: string[]): number {
        let invalidatedCount = 0;

        for (const [key, entry] of this.cache.entries()) {
            if (tags.some(tag => entry.tags.includes(tag))) {
                this.cache.delete(key);
                invalidatedCount++;
            }
        }

        return invalidatedCount;
    }

    /**
     * Invalidate entries by pattern matching
     */
    invalidateByPattern(pattern: RegExp): number {
        let invalidatedCount = 0;

        for (const key of this.cache.keys()) {
            if (pattern.test(key)) {
                this.cache.delete(key);
                invalidatedCount++;
            }
        }

        return invalidatedCount;
    }

    /**
     * Get cache statistics
     */
    getStats(): CacheStats {
        const hitRate = this.stats.accessCount > 0
            ? (this.stats.hits / this.stats.accessCount) * 100
            : 0;

        const averageAccessTime = this.stats.accessCount > 0
            ? this.stats.totalAccessTime / this.stats.accessCount
            : 0;

        return {
            hits: this.stats.hits,
            misses: this.stats.misses,
            size: this.cache.size,
            maxSize: this.maxSize,
            hitRate,
            averageAccessTime
        };
    }

    /**
     * Reset cache statistics
     */
    resetStats(): void {
        this.stats = {
            hits: 0,
            misses: 0,
            totalAccessTime: 0,
            accessCount: 0
        };
    }

    /**
     * Get all cache keys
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
     * Check if entry is expired
     */
    private isExpired(entry: CacheEntry<any>): boolean {
        return Date.now() - entry.timestamp > entry.ttl;
    }

    /**
     * Evict least used entries when cache is full
     */
    private evictLeastUsed(): void {
        const entries = Array.from(this.cache.entries());

        // Sort by access count and last accessed time
        entries.sort((a, b) => {
            const aScore = a[1].accessCount + (Date.now() - a[1].lastAccessed) / 1000000;
            const bScore = b[1].accessCount + (Date.now() - b[1].lastAccessed) / 1000000;
            return aScore - bScore;
        });

        // Remove 10% of entries
        const toRemove = Math.ceil(this.maxSize * 0.1);
        for (let i = 0; i < toRemove && i < entries.length; i++) {
            this.cache.delete(entries[i][0]);
        }
    }

    /**
     * Start periodic cleanup of expired entries
     */
    private startCleanupInterval(): void {
        setInterval(() => {
            this.cleanupExpired();
        }, 60000); // Clean up every minute
    }

    /**
     * Remove expired entries from cache
     */
    private cleanupExpired(): void {
        for (const [key, entry] of this.cache.entries()) {
            if (this.isExpired(entry)) {
                this.cache.delete(key);
            }
        }
    }
}

// Specialized caches for different types of data
export class ManifestComponentCache extends ManifestCache {
    constructor() {
        super(500, 10 * 60 * 1000); // 10 minutes TTL for components
    }

    /**
     * Cache a manifest component with intelligent key generation
     */
    cacheComponent(componentId: string, context: any, component: any): void {
        const key = `component:${componentId}:${JSON.stringify(context)}`;
        this.set(key, component, {
            tags: ['component', componentId],
            ttl: 10 * 60 * 1000 // 10 minutes
        });
    }

    /**
     * Get a cached manifest component
     */
    getComponent(componentId: string, context: any): any {
        const key = `component:${componentId}:${JSON.stringify(context)}`;
        return this.get(key);
    }

    /**
     * Invalidate all components for a specific component ID
     */
    invalidateComponent(componentId: string): number {
        return this.invalidateByTags([componentId]);
    }
}

export class ManifestDataCache extends ManifestCache {
    constructor() {
        super(200, 5 * 60 * 1000); // 5 minutes TTL for data
    }

    /**
     * Cache manifest data
     */
    cacheData(dataId: string, data: any, options: CacheOptions = {}): void {
        const key = `data:${dataId}`;
        this.set(key, data, {
            tags: ['data', dataId],
            ...options
        });
    }

    /**
     * Get cached manifest data
     */
    getData(dataId: string): any {
        const key = `data:${dataId}`;
        return this.get(key);
    }

    /**
     * Invalidate data by ID
     */
    invalidateData(dataId: string): boolean {
        const key = `data:${dataId}`;
        return this.delete(key);
    }
}

export class APICache extends ManifestCache {
    constructor() {
        super(100, 2 * 60 * 1000); // 2 minutes TTL for API responses
    }

    /**
     * Cache API response
     */
    cacheAPIResponse(endpoint: string, params: any, response: any): void {
        const key = `api:${endpoint}:${JSON.stringify(params)}`;
        this.set(key, response, {
            tags: ['api', endpoint],
            ttl: 2 * 60 * 1000 // 2 minutes
        });
    }

    /**
     * Get cached API response
     */
    getAPIResponse(endpoint: string, params: any): any {
        const key = `api:${endpoint}:${JSON.stringify(params)}`;
        return this.get(key);
    }

    /**
     * Invalidate all API responses for an endpoint
     */
    invalidateEndpoint(endpoint: string): number {
        return this.invalidateByTags([endpoint]);
    }
}

// Global cache instances
export const componentCache = new ManifestComponentCache();
export const dataCache = new ManifestDataCache();
export const apiCache = new APICache();

// Cache manager for coordinating multiple caches
export class CacheManager {
    private caches: Map<string, ManifestCache> = new Map();

    constructor() {
        this.caches.set('component', componentCache);
        this.caches.set('data', dataCache);
        this.caches.set('api', apiCache);
    }

    /**
     * Get cache statistics for all caches
     */
    getAllStats(): Record<string, CacheStats> {
        const stats: Record<string, CacheStats> = {};

        for (const [name, cache] of this.caches.entries()) {
            stats[name] = cache.getStats();
        }

        return stats;
    }

    /**
     * Clear all caches
     */
    clearAll(): void {
        for (const cache of this.caches.values()) {
            cache.clear();
        }
    }

    /**
     * Invalidate by tags across all caches
     */
    invalidateByTags(tags: string[]): number {
        let totalInvalidated = 0;

        for (const cache of this.caches.values()) {
            totalInvalidated += cache.invalidateByTags(tags);
        }

        return totalInvalidated;
    }

    /**
     * Get combined cache statistics
     */
    getCombinedStats(): {
        totalHits: number;
        totalMisses: number;
        totalSize: number;
        averageHitRate: number;
    } {
        const allStats = this.getAllStats();
        let totalHits = 0;
        let totalMisses = 0;
        let totalSize = 0;
        let totalAccesses = 0;

        for (const stats of Object.values(allStats)) {
            totalHits += stats.hits;
            totalMisses += stats.misses;
            totalSize += stats.size;
            totalAccesses += stats.hits + stats.misses;
        }

        return {
            totalHits,
            totalMisses,
            totalSize,
            averageHitRate: totalAccesses > 0 ? (totalHits / totalAccesses) * 100 : 0
        };
    }
}

// Export singleton cache manager
export const cacheManager = new CacheManager();

export default ManifestCache;
