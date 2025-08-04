import { EventEmitter } from 'events';
import { createClient } from 'redis';
import { AuditLogger } from '@aibos/audit-logger';
// Logger removed - using console instead
import {
  CrashReport,
  CrashPattern,
  CrashReportSchema,
  CrashPatternSchema,
  RecoveryStrategy,
} from './types';

export class CrashTracker extends EventEmitter {
  private redis: ReturnType<typeof createClient>;
  private auditLogger: AuditLogger;
  // Logger removed - using console instead
  private patterns: Map<string, CrashPattern> = new Map();
  private recoveryStrategies: Map<string, RecoveryStrategy> = new Map();

  constructor(redisUrl: string, auditLogger: AuditLogger) {
    super();
    this.redis = createClient({ url: redisUrl });
    this.auditLogger = auditLogger;
    // Logger initialization removed
    this.initializeRedis();
  }

  async initializeRedis(): Promise<void> {
    try {
      await this.redis.connect();
      console.log('CrashTracker: Redis connected');
    } catch (error) {
      console.error('CrashTracker: Failed to connect to Redis', { error });
      throw error;
    }
  }

  /**
   * Report a crash for an application
   */
  async reportCrash(
    appId: string,
    error: Error | string,
    context?: Record<string, unknown>
  ): Promise<CrashReport> {
    const crashReport: CrashReport = {
      appId,
      timestamp: new Date(),
      error: typeof error === 'string' ? error : error.message,
      stackTrace: error instanceof Error ? error.stack : undefined,
      context,
      severity: this.determineSeverity(error),
      recoveryAttempted: false,
      recoverySuccessful: false,
    };

    // Validate the crash report
    const validated = CrashReportSchema.parse(crashReport);

    // Store in Redis
    await this.storeCrashReport(validated);

    // Update patterns
    await this.updateCrashPatterns(validated);

    // Attempt recovery if needed
    if (await this.shouldAttemptRecovery(appId)) {
      await this.attemptRecovery(appId, validated);
    }

    // Log to audit system
    await this.auditLogger.log('crash_detected', {
      appId,
      error: validated.error,
      severity: validated.severity,
      context: validated.context,
    });

    // Emit event
    this.emit('crash', validated);

    console.warn('Crash detected', {
      appId,
      error: validated.error,
      severity: validated.severity,
    });

    return validated;
  }

  /**
   * Get crash reports for an application
   */
  async getCrashReports(
    appId: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<CrashReport[]> {
    const key = `crashes:${appId}`;
    const reports = await this.redis.lRange(key, offset, offset + limit - 1);

    return reports
      .map((report) => JSON.parse(report))
      .map((report) => ({
        ...report,
        timestamp: new Date(report.timestamp),
      }))
      .filter((report) => CrashReportSchema.safeParse(report).success);
  }

  /**
   * Get crash patterns across all applications
   */
  async getCrashPatterns(): Promise<CrashPattern[]> {
    const patterns = await this.redis.hGetAll('crash_patterns');
    return Object.values(patterns)
      .map((pattern) => JSON.parse(pattern))
      .map((pattern) => ({
        ...pattern,
        lastOccurrence: new Date(pattern.lastOccurrence),
      }))
      .filter((pattern) => CrashPatternSchema.safeParse(pattern).success);
  }

  /**
   * Set recovery strategy for an application
   */
  setRecoveryStrategy(appId: string, strategy: RecoveryStrategy): void {
    this.recoveryStrategies.set(appId, strategy);
    console.log('Recovery strategy set', { appId, strategy });
  }

  /**
   * Get crash statistics for an application
   */
  async getCrashStats(
    appId: string,
    hours: number = 24
  ): Promise<{
    totalCrashes: number;
    crashesBySeverity: Record<string, number>;
    averageCrashesPerHour: number;
    lastCrash: Date | null;
  }> {
    const reports = await this.getCrashReports(appId, 1000);
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    const recentReports = reports.filter((report) => report.timestamp > cutoff);

    const crashesBySeverity: Record<string, number> = {};
    recentReports.forEach((report) => {
      crashesBySeverity[report.severity] = (crashesBySeverity[report.severity] || 0) + 1;
    });

    return {
      totalCrashes: recentReports.length,
      crashesBySeverity,
      averageCrashesPerHour: recentReports.length / hours,
      lastCrash: recentReports.length > 0 ? recentReports[0].timestamp : null,
    };
  }

  private async storeCrashReport(report: CrashReport): Promise<void> {
    const key = `crashes:${report.appId}`;
    const reportJson = JSON.stringify(report);

    // Store in Redis list (most recent first)
    await this.redis.lPush(key, reportJson);

    // Keep only last 1000 crashes per app
    await this.redis.lTrim(key, 0, 999);

    // Set expiration (30 days)
    await this.redis.expire(key, 30 * 24 * 60 * 60);
  }

  private async updateCrashPatterns(report: CrashReport): Promise<void> {
    const errorPattern = this.extractErrorPattern(report.error);
    const patternKey = `pattern:${errorPattern}`;

    const existingPattern = await this.redis.hGet('crash_patterns', patternKey);

    if (existingPattern) {
      const pattern: CrashPattern = JSON.parse(existingPattern);
      pattern.frequency += 1;
      pattern.lastOccurrence = new Date();
      if (!pattern.apps.includes(report.appId)) {
        pattern.apps.push(report.appId);
      }

      await this.redis.hSet('crash_patterns', patternKey, JSON.stringify(pattern));
    } else {
      const newPattern: CrashPattern = {
        pattern: errorPattern,
        frequency: 1,
        lastOccurrence: new Date(),
        apps: [report.appId],
        severity: report.severity,
      };

      await this.redis.hSet('crash_patterns', patternKey, JSON.stringify(newPattern));
    }
  }

  private extractErrorPattern(error: string): string {
    // Extract common error patterns (e.g., "TypeError: Cannot read property 'x' of undefined")
    const match = error.match(/^(\w+Error):\s*(.+)/);
    if (match) {
      return `${match[1]}: ${match[2].split(' ').slice(0, 3).join(' ')}`;
    }
    return error.split(' ').slice(0, 5).join(' ');
  }

  private determineSeverity(error: Error | string): 'low' | 'medium' | 'high' | 'critical' {
    const errorStr = typeof error === 'string' ? error : error.message;

    // Critical errors
    if (errorStr.includes('OutOfMemoryError') || errorStr.includes('FATAL')) {
      return 'critical';
    }

    // High severity errors
    if (errorStr.includes('TypeError') || errorStr.includes('ReferenceError')) {
      return 'high';
    }

    // Medium severity errors
    if (errorStr.includes('NetworkError') || errorStr.includes('TimeoutError')) {
      return 'medium';
    }

    // Default to low
    return 'low';
  }

  private async shouldAttemptRecovery(appId: string): Promise<boolean> {
    const stats = await this.getCrashStats(appId, 1); // Last hour
    return stats.totalCrashes >= 3; // Attempt recovery after 3 crashes in an hour
  }

  private async attemptRecovery(appId: string, crashReport: CrashReport): Promise<void> {
    const strategy = this.recoveryStrategies.get(appId) || 'restart';

    console.log('Attempting recovery', { appId, strategy });

    try {
      switch (strategy) {
        case 'restart':
          await this.performRestart(appId);
          break;
        case 'circuit_breaker':
          await this.activateCircuitBreaker(appId);
          break;
        case 'graceful_degradation':
          await this.enableGracefulDegradation(appId);
          break;
        default:
          console.warn('Unknown recovery strategy', { appId, strategy });
      }

      // Update crash report
      crashReport.recoveryAttempted = true;
      crashReport.recoverySuccessful = true;

      await this.auditLogger.log('recovery_attempted', {
        appId,
        strategy,
        success: true,
        crashError: crashReport.error,
      });
    } catch (error) {
      crashReport.recoveryAttempted = true;
      crashReport.recoverySuccessful = false;

      await this.auditLogger.log('recovery_failed', {
        appId,
        strategy,
        error: error instanceof Error ? error.message : String(error),
      });

      console.error('Recovery failed', { appId, strategy, error });
    }
  }

  private async performRestart(appId: string): Promise<void> {
    // TODO: Implement actual app restart logic
    console.log('Performing app restart', { appId });
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate restart
  }

  private async activateCircuitBreaker(appId: string): Promise<void> {
    // TODO: Implement circuit breaker logic
    console.log('Activating circuit breaker', { appId });
    await this.redis.set(`circuit_breaker:${appId}`, 'open', { EX: 300 }); // 5 minutes
  }

  private async enableGracefulDegradation(appId: string): Promise<void> {
    // TODO: Implement graceful degradation logic
    console.log('Enabling graceful degradation', { appId });
    await this.redis.set(`degradation:${appId}`, 'enabled', { EX: 600 }); // 10 minutes
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}
