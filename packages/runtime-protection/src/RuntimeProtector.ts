import { EventEmitter } from 'events';
import { createClient } from 'redis';
import cron from 'node-cron';
import { AuditLogger } from '@aibos/audit-logger';
import { CrashTracker } from './CrashTracker';
import { RateLimiter } from './RateLimiter';
import { ErrorClassifier } from './ErrorClassifier';
import {
  RuntimeProtectionConfig,
  RuntimeProtectionConfigSchema,
  ProtectionEvent,
  PerformanceMetric,
  PerformanceMetricSchema,
} from './types';

export class RuntimeProtector extends EventEmitter {
  private redis: ReturnType<typeof createClient>;
  private auditLogger: AuditLogger;
  private config: RuntimeProtectionConfig;

  private crashTracker: CrashTracker;
  private rateLimiter: RateLimiter;
  private errorClassifier: ErrorClassifier;

  private cleanupJob?: cron.ScheduledTask;
  private metricsJob?: cron.ScheduledTask;
  private isInitialized = false;

  constructor(
    redisUrl: string,
    auditLogger: AuditLogger,
    config?: Partial<RuntimeProtectionConfig>
  ) {
    super();
    this.redis = createClient({ url: redisUrl });
    this.auditLogger = auditLogger;
    this.config = RuntimeProtectionConfigSchema.parse({
      crashDetection: {
        enabled: true,
        maxCrashesPerHour: 10,
        recoveryTimeout: 30000,
        patternDetection: true,
      },
      rateLimiting: { enabled: true, defaultLimit: 100, defaultWindow: 60000 },
      errorClassification: { enabled: true, autoRetry: false, maxRetries: 3 },
      monitoring: { enabled: true, metricsInterval: 60000, alertThreshold: 0.8 },
      ...config,
    });

    this.crashTracker = new CrashTracker(redisUrl, auditLogger);
    this.rateLimiter = new RateLimiter(redisUrl, auditLogger);
    this.errorClassifier = new ErrorClassifier(auditLogger);
  }

  /**
   * Initialize the runtime protector
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      await this.redis.connect();
      console.log('RuntimeProtector: Redis connected');

      // Initialize components
      await this.crashTracker.initializeRedis();
      await this.rateLimiter.initializeRedis();

      // Set up event listeners
      this.setupEventListeners();

      // Start background jobs
      this.startBackgroundJobs();

      this.isInitialized = true;
      console.log('RuntimeProtector initialized successfully');

      await this.auditLogger.log('runtime_protector_initialized', {
        config: this.config,
      });
    } catch (error) {
      console.error('RuntimeProtector initialization failed', { error });
      throw error;
    }
  }

  /**
   * Report a crash for an application
   */
  async reportCrash(appId: string, error: Error | string, context?: Record<string, unknown>) {
    if (!this.config.crashDetection.enabled) {
      return;
    }

    try {
      const crashReport = await this.crashTracker.reportCrash(appId, error, context);

      // Emit protection event
      const event: ProtectionEvent = {
        type: 'crash',
        appId,
        timestamp: new Date(),
        data: { crashReport },
        severity: crashReport.severity,
      };

      this.emit('protection_event', event);

      return crashReport;
    } catch (error) {
      console.error('Failed to report crash', { appId, error });
    }
  }

  /**
   * Check rate limit for a request
   */
  async checkRateLimit(key: string, identifier: string, weight: number = 1) {
    if (!this.config.rateLimiting.enabled) {
      return { allowed: true, info: null };
    }

    try {
      const result = await this.rateLimiter.checkLimit(key, identifier, weight);

      if (!result.allowed) {
        const event: ProtectionEvent = {
          type: 'rate_limit_exceeded',
          appId: identifier,
          timestamp: new Date(),
          data: { key, weight, info: result.info },
          severity: 'medium',
        };

        this.emit('protection_event', event);
      }

      return result;
    } catch (error) {
      console.error('Failed to check rate limit', { key, identifier, error });
      return { allowed: true, info: null };
    }
  }

  /**
   * Classify an error
   */
  async classifyError(error: unknown, context?: Record<string, unknown>) {
    if (!this.config.errorClassification.enabled) {
      return null;
    }

    try {
      const classifiedError = await this.errorClassifier.classifyError(error, context);

      const event: ProtectionEvent = {
        type: 'error_classified',
        appId: (context?.appId as string) || 'unknown',
        timestamp: new Date(),
        data: { classifiedError },
        severity: classifiedError.classification.severity,
      };

      this.emit('protection_event', event);

      // Attempt automatic retry if enabled
      if (this.config.errorClassification.autoRetry && classifiedError.classification.retryable) {
        const retryResult = await this.errorClassifier.attemptRetry(
          classifiedError,
          this.config.errorClassification.maxRetries
        );

        if (retryResult.success) {
          console.log('Automatic retry successful', {
            attempts: retryResult.attempts,
            error: this.extractErrorMessage(error),
          });
        }
      }

      return classifiedError;
    } catch (error) {
      console.error('Failed to classify error', { error });
      return null;
    }
  }

  /**
   * Record performance metrics
   */
  async recordMetrics(metrics: PerformanceMetric): Promise<void> {
    if (!this.config.monitoring.enabled) {
      return;
    }

    try {
      const validated = PerformanceMetricSchema.parse(metrics);

      // Store metrics in Redis
      const key = `metrics:${metrics.appId}:${metrics.timestamp.getTime()}`;
      await this.redis.setEx(key, 3600, JSON.stringify(validated)); // 1 hour TTL

      // Check for alerts
      if (metrics.errorRate > this.config.monitoring.alertThreshold) {
        await this.auditLogger.log('performance_alert', {
          appId: metrics.appId,
          errorRate: metrics.errorRate,
          threshold: this.config.monitoring.alertThreshold,
          cpuUsage: metrics.cpuUsage,
          memoryUsage: metrics.memoryUsage,
        });

        console.warn('Performance alert triggered', {
          appId: metrics.appId,
          errorRate: metrics.errorRate,
          threshold: this.config.monitoring.alertThreshold,
        });
      }
    } catch (error) {
      console.error('Failed to record metrics', { error });
    }
  }

  /**
   * Get protection statistics
   */
  async getStats() {
    try {
      const [crashStats, rateLimitStats, errorStats] = await Promise.all([
        this.crashTracker.getCrashPatterns(),
        this.rateLimiter.getStats('api'),
        this.errorClassifier.getErrorStats(),
      ]);

      return {
        crashes: {
          totalPatterns: crashStats.length,
          patterns: crashStats,
        },
        rateLimiting: rateLimitStats,
        errors: errorStats,
        config: this.config,
      };
    } catch (error) {
      console.error('Failed to get protection stats', { error });
      return null;
    }
  }

  /**
   * Set recovery strategy for an application
   */
  setRecoveryStrategy(
    appId: string,
    strategy: 'restart' | 'rollback' | 'circuit_breaker' | 'graceful_degradation' | 'fallback'
  ): void {
    this.crashTracker.setRecoveryStrategy(appId, strategy);
  }

  /**
   * Set rate limit configuration
   */
  setRateLimitConfig(
    key: string,
    config: {
      windowMs: number;
      maxRequests: number;
      skipSuccessfulRequests: boolean;
      skipFailedRequests: boolean;
    }
  ): void {
    this.rateLimiter.setConfig(key, config);
  }

  /**
   * Add custom error classification rule
   */
  addErrorClassificationRule(
    pattern: string,
    classification: {
      category:
        | 'validation'
        | 'authentication'
        | 'authorization'
        | 'resource'
        | 'network'
        | 'database'
        | 'external_service'
        | 'internal'
        | 'unknown';
      severity: 'low' | 'medium' | 'high' | 'critical';
      userActionable: boolean;
      retryable: boolean;
      suggestions?: string[];
    }
  ): void {
    this.errorClassifier.addClassificationRule(pattern, classification);
  }

  /**
   * Get crash tracker instance
   */
  getCrashTracker(): CrashTracker {
    return this.crashTracker;
  }

  /**
   * Get rate limiter instance
   */
  getRateLimiter(): RateLimiter {
    return this.rateLimiter;
  }

  /**
   * Get error classifier instance
   */
  getErrorClassifier(): ErrorClassifier {
    return this.errorClassifier;
  }

  private setupEventListeners(): void {
    // Listen to crash events
    this.crashTracker.on('crash', (crashReport) => {
      this.emit('crash', crashReport);
    });

    // Listen to protection events
    this.on('protection_event', async (event: ProtectionEvent) => {
      await this.auditLogger.log('protection_event', {
        type: event.type,
        appId: event.appId,
        severity: event.severity,
        data: event.data,
      });
    });
  }

  private startBackgroundJobs(): void {
    // Cleanup job - run every hour
    this.cleanupJob = cron.schedule('0 * * * *', async () => {
      try {
        await this.rateLimiter.cleanup();
        console.log('Background cleanup completed');
      } catch (error) {
        console.error('Background cleanup failed', { error });
      }
    });

    // Metrics collection job - run every minute
    if (this.config.monitoring.enabled) {
      this.metricsJob = cron.schedule('* * * * *', async () => {
        try {
          // Collect system metrics
          const systemMetrics = await this.collectSystemMetrics();
          await this.recordMetrics(systemMetrics);
        } catch (error) {
          console.error('Metrics collection failed', { error });
        }
      });
    }
  }

  private async collectSystemMetrics(): Promise<PerformanceMetric> {
    // TODO: Implement actual system metrics collection
    // This is a placeholder implementation
    return {
      appId: 'system',
      timestamp: new Date(),
      cpuUsage: Math.random() * 100,
      memoryUsage: Math.random() * 1024 * 1024 * 1024, // Random memory usage
      responseTime: Math.random() * 1000,
      errorRate: Math.random(),
      throughput: Math.random() * 1000,
    };
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    return String(error);
  }

  /**
   * Shutdown the runtime protector
   */
  async shutdown(): Promise<void> {
    try {
      // Stop background jobs
      if (this.cleanupJob) {
        this.cleanupJob.stop();
      }
      if (this.metricsJob) {
        this.metricsJob.stop();
      }

      // Disconnect components
      await Promise.all([
        this.crashTracker.disconnect(),
        this.rateLimiter.disconnect(),
        this.redis.disconnect(),
      ]);

      this.isInitialized = false;
      console.log('RuntimeProtector shutdown completed');

      await this.auditLogger.log('runtime_protector_shutdown', {});
    } catch (error) {
      console.error('RuntimeProtector shutdown failed', { error });
      throw error;
    }
  }
}
