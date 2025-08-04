/**
 * 🚀 Performance Monitor for AI-BOS Platform
 *
 * Real-time performance monitoring and optimization
 */

export interface PerformanceMetrics {
  manifestLoadTime: number;
  apiResponseTime: number;
  bundleSize: number;
  memoryUsage: number;
  renderTime: number;
  cacheHitRate: number;
  errorRate: number;
}

export interface PerformanceEvent {
  type: 'manifest_load' | 'api_call' | 'render' | 'cache_hit' | 'error';
  duration: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: PerformanceMetrics;
  private events: PerformanceEvent[] = [];
  private readonly observers: ((metrics: PerformanceMetrics) => void)[] = [];
  private isMonitoring = false;

  private constructor() {
    this.metrics = {
      manifestLoadTime: 0,
      apiResponseTime: 0,
      bundleSize: 0,
      memoryUsage: 0,
      renderTime: 0,
      cacheHitRate: 0,
      errorRate: 0,
    };
  }

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  /**
   * Start performance monitoring
   */
  startMonitoring(): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    this.initializeMetrics();
    this.startPeriodicUpdates();

    console.log('🚀 Performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring(): void {
    this.isMonitoring = false;
    console.log('⏹️ Performance monitoring stopped');
  }

  /**
   * Record a performance event
   */
  recordEvent(event: PerformanceEvent): void {
    this.events.push(event);
    this.updateMetrics();

    // Keep only last 1000 events
    if (this.events.length > 1000) {
      this.events = this.events.slice(-1000);
    }
  }

  /**
   * Record manifest load time
   */
  recordManifestLoad(duration: number, manifestId?: string): void {
    this.recordEvent({
      type: 'manifest_load',
      duration,
      timestamp: Date.now(),
      metadata: { manifestId },
    });
  }

  /**
   * Record API call time
   */
  recordApiCall(duration: number, endpoint?: string): void {
    this.recordEvent({
      type: 'api_call',
      duration,
      timestamp: Date.now(),
      metadata: { endpoint },
    });
  }

  /**
   * Record render time
   */
  recordRender(duration: number, componentId?: string): void {
    this.recordEvent({
      type: 'render',
      duration,
      timestamp: Date.now(),
      metadata: { componentId },
    });
  }

  /**
   * Record cache hit
   */
  recordCacheHit(cacheKey: string): void {
    this.recordEvent({
      type: 'cache_hit',
      duration: 0,
      timestamp: Date.now(),
      metadata: { cacheKey },
    });
  }

  /**
   * Record error
   */
  recordError(error: Error, context?: string): void {
    this.recordEvent({
      type: 'error',
      duration: 0,
      timestamp: Date.now(),
      metadata: { error: error.message, context },
    });
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * Get performance events
   */
  getEvents(): PerformanceEvent[] {
    return [...this.events];
  }

  /**
   * Subscribe to metrics updates
   */
  subscribe(callback: (metrics: PerformanceMetrics) => void): () => void {
    this.observers.push(callback);

    // Return unsubscribe function
    return (): void => {
      const _index = this.observers.indexOf(callback);
      if (index > -1) {
        this.observers.splice(index, 1);
      }
    };
  }

  /**
   * Export performance data
   */
  exportData(): { metrics: PerformanceMetrics; events: PerformanceEvent[] } {
    return {
      metrics: this.getMetrics(),
      events: this.getEvents(),
    };
  }

  /**
   * Get performance summary
   */
  getSummary(): {
    averageManifestLoadTime: number;
    averageApiResponseTime: number;
    averageRenderTime: number;
    cacheHitRate: number;
    errorRate: number;
    totalEvents: number;
  } {
    const _manifestLoads = this.events.filter((e) => e.type === 'manifest_load');
    const _apiCalls = this.events.filter((e) => e.type === 'api_call');
    const _renders = this.events.filter((e) => e.type === 'render');
    const _cacheHits = this.events.filter((e) => e.type === 'cache_hit');
    const _errors = this.events.filter((e) => e.type === 'error');

    return {
      averageManifestLoadTime:
        manifestLoads.length > 0
          ? manifestLoads.reduce((sum, e): number => sum + e.duration, 0) / manifestLoads.length
          : 0,
      averageApiResponseTime:
        apiCalls.length > 0
          ? apiCalls.reduce((sum, e): number => sum + e.duration, 0) / apiCalls.length
          : 0,
      averageRenderTime:
        renders.length > 0
          ? renders.reduce((sum, e): number => sum + e.duration, 0) / renders.length
          : 0,
      cacheHitRate: cacheHits.length / Math.max(this.events.length, 1),
      errorRate: errors.length / Math.max(this.events.length, 1),
      totalEvents: this.events.length,
    };
  }

  /**
   * Check if performance meets targets
   */
  checkPerformanceTargets(): {
    manifestLoadTime: boolean;
    apiResponseTime: boolean;
    renderTime: boolean;
    errorRate: boolean;
  } {
    const _summary = this.getSummary();

    return {
      manifestLoadTime: summary.averageManifestLoadTime < 100,
      apiResponseTime: summary.averageApiResponseTime < 500,
      renderTime: summary.averageRenderTime < 50,
      errorRate: summary.errorRate < 0.01,
    };
  }

  private initializeMetrics(): void {
    // Initialize bundle size
    if (typeof window !== 'undefined') {
      const _scripts = document.querySelectorAll('script[src]');
      let totalSize = 0;
      scripts.forEach((script) => {
        const _src = script.getAttribute('_src');
        if (src && src.includes('_next')) {
          // Estimate size based on script loading
          totalSize += 100; // Rough estimate
        }
      });
      this.metrics.bundleSize = totalSize;
    }

    // Initialize memory usage
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      this.metrics.memoryUsage = (performance as any).memory.usedJSHeapSize / 1024 / 1024;
    }
  }

  private updateMetrics(): void {
    const _summary = this.getSummary();

    this.metrics = {
      manifestLoadTime: summary.averageManifestLoadTime,
      apiResponseTime: summary.averageApiResponseTime,
      bundleSize: this.metrics.bundleSize,
      memoryUsage: this.getMemoryUsage(),
      renderTime: summary.averageRenderTime,
      cacheHitRate: summary.cacheHitRate,
      errorRate: summary.errorRate,
    };

    // Notify observers
    this.observers.forEach((callback) => callback(this.metrics));
  }

  private getMemoryUsage(): number {
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      return (performance as any).memory.usedJSHeapSize / 1024 / 1024;
    }
    return 0;
  }

  private startPeriodicUpdates(): void {
    setInterval((): void => {
      if (this.isMonitoring) {
        this.updateMetrics();
      }
    }, 5000); // Update every 5 seconds
  }
}

// Export singleton instance
export const _performanceMonitor = PerformanceMonitor.getInstance();

// Auto-start monitoring in development
if (process.env.NODE_ENV === 'development') {
  performanceMonitor.startMonitoring();
}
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

export {};
