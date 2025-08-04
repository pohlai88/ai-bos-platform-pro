import { createClient } from 'redis';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import {
  AuditLogEntry,
  AuditLogFilter,
  AuditLogSummary,
  AuditLoggerConfig,
  AuditLogEntrySchema,
  AuditLogFilterSchema,
  AuditLoggerConfigSchema,
} from './types';
// Logger removed - using console instead

export class AuditLogger {
  private appId: string;
  private tenantId: string;
  private config: AuditLoggerConfig;
  private redis: ReturnType<typeof createClient>;
  private supabase: ReturnType<typeof createSupabaseClient>;
  private logBuffer: AuditLogEntry[] = [];
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(appId: string, tenantId: string, config?: Partial<AuditLoggerConfig>) {
    this.appId = appId;
    this.tenantId = tenantId;
    this.config = AuditLoggerConfigSchema.parse({
      enableDatabaseLogging: true,
      enableRedisLogging: true,
      enableConsoleLogging: false,
      retentionDays: 90,
      batchSize: 100,
      flushInterval: 5000,
      maxLogSize: 1024 * 1024,
      ...config,
    });

    this.redis = createClient({
      url: process.env['REDIS_URL'] || 'redis://localhost:6379',
    });

    this.supabase = createSupabaseClient(
      process.env['SUPABASE_URL']!,
      process.env['SUPABASE_SERVICE_ROLE_KEY']!
    );

    this.redis.connect().catch(console.error);
    this.setupFlushTimer();
  }

  async log(
    action: string,
    details: Record<string, unknown> = {},
    options: {
      userId?: string;
      resourceType?: string;
      resourceId?: string;
      severity?: 'info' | 'warning' | 'error' | 'critical';
      ipAddress?: string;
      userAgent?: string;
    } = {}
  ): Promise<void> {
    const logEntry: AuditLogEntry = {
      tenantId: this.tenantId,
      appId: this.appId,
      action,
      details,
      severity: options.severity || 'info',
      timestamp: new Date(),
      ...options,
    };

    // Validate log entry
    const validatedEntry = AuditLogEntrySchema.parse(logEntry);

    // Add to buffer
    this.logBuffer.push(validatedEntry);

    // Log to console if enabled
    if (this.config.enableConsoleLogging) {
      console.log(`Audit: ${action}`, {
        ...validatedEntry,
        timestamp: validatedEntry.timestamp.toISOString(),
      });
    }

    // Flush if buffer is full
    if (this.logBuffer.length >= this.config.batchSize) {
      await this.flush();
    }
  }

  async getLogs(filter: AuditLogFilter): Promise<AuditLogEntry[]> {
    const validatedFilter = AuditLogFilterSchema.parse(filter);

    const logs: AuditLogEntry[] = [];

    if (this.config.enableDatabaseLogging) {
      const dbLogs = await this.getLogsFromDatabase(validatedFilter);
      logs.push(...dbLogs);
    }

    if (this.config.enableRedisLogging) {
      const redisLogs = await this.getLogsFromRedis(validatedFilter);
      logs.push(...redisLogs);
    }

    // Sort by timestamp (newest first)
    return logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async getRecentLogs(actions: string[], limit: number = 10): Promise<AuditLogEntry[]> {
    return this.getLogs({
      appId: this.appId,
      limit,
      offset: 0,
      action: actions.length === 1 ? actions[0] : undefined,
    });
  }

  async getLogSummary(filter: AuditLogFilter): Promise<AuditLogSummary> {
    const logs = await this.getLogs(filter);

    const logsByAction: Record<string, number> = {};
    const logsBySeverity: Record<string, number> = {};
    const logsByApp: Record<string, number> = {};
    const recentViolations: AuditLogEntry[] = [];

    for (const log of logs) {
      // Count by action
      logsByAction[log.action] = (logsByAction[log.action] || 0) + 1;

      // Count by severity
      logsBySeverity[log.severity] = (logsBySeverity[log.severity] || 0) + 1;

      // Count by app
      if (log.appId) {
        logsByApp[log.appId] = (logsByApp[log.appId] || 0) + 1;
      }

      // Collect violations
      if (log.severity === 'error' || log.severity === 'critical') {
        recentViolations.push(log);
      }
    }

    return {
      totalLogs: logs.length,
      logsByAction,
      logsBySeverity,
      logsByApp,
      recentViolations: recentViolations.slice(0, 10),
    };
  }

  async exportLogs(
    filter: AuditLogFilter,
    format: 'json' | 'csv' | 'xml' = 'json'
  ): Promise<string> {
    const logs = await this.getLogs(filter);

    switch (format) {
      case 'csv':
        return this.convertToCSV(logs);
      case 'xml':
        return this.convertToXML(logs);
      case 'json':
      default:
        return JSON.stringify(logs, null, 2);
    }
  }

  async cleanup(): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

    if (this.config.enableDatabaseLogging) {
      await this.cleanupDatabase(cutoffDate);
    }

    if (this.config.enableRedisLogging) {
      await this.cleanupRedis(cutoffDate);
    }
  }

  async destroy(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    await this.flush();
    await this.redis.quit();
  }

  private async flush(): Promise<void> {
    if (this.logBuffer.length === 0) return;

    const logsToFlush = [...this.logBuffer];
    this.logBuffer = [];

    try {
      if (this.config.enableDatabaseLogging) {
        await this.flushToDatabase(logsToFlush);
      }

      if (this.config.enableRedisLogging) {
        await this.flushToRedis(logsToFlush);
      }
    } catch (error) {
      console.error('Failed to flush audit logs', { error });
      // Re-add logs to buffer for retry
      this.logBuffer.unshift(...logsToFlush);
    }
  }

  private async flushToDatabase(logs: AuditLogEntry[]): Promise<void> {
    const { error } = await this.supabase.from('audit_logs').insert(
      logs.map((log) => ({
        ...log,
        timestamp: log.timestamp.toISOString(),
      }))
    );

    if (error) {
      throw new Error(`Failed to insert audit logs: ${error.message}`);
    }
  }

  private async flushToRedis(logs: AuditLogEntry[]): Promise<void> {
    const multi = this.redis.multi();

    logs.forEach((log) => {
      const key = `audit:${this.tenantId}:${this.appId}:${log.timestamp.getTime()}`;
      multi.setEx(key, this.config.retentionDays * 24 * 60 * 60, JSON.stringify(log));
    });

    await multi.exec();
  }

  private async getLogsFromDatabase(filter: AuditLogFilter): Promise<AuditLogEntry[]> {
    let query = this.supabase
      .from('audit_logs')
      .select('*')
      .eq('tenant_id', filter.tenantId || this.tenantId)
      .eq('app_id', filter.appId || this.appId)
      .range(filter.offset || 0, (filter.offset || 0) + (filter.limit || 100) - 1)
      .order('timestamp', { ascending: false });

    if (filter.userId) query = query.eq('user_id', filter.userId);
    if (filter.action) query = query.eq('action', filter.action);
    if (filter.resourceType) query = query.eq('resource_type', filter.resourceType);
    if (filter.resourceId) query = query.eq('resource_id', filter.resourceId);
    if (filter.severity) query = query.eq('severity', filter.severity);
    if (filter.startDate) query = query.gte('timestamp', filter.startDate.toISOString());
    if (filter.endDate) query = query.lte('timestamp', filter.endDate.toISOString());

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch audit logs: ${error.message}`);
    }

    return (data || []).map((log: any) => ({
      ...log,
      timestamp: new Date(log['created_at']),
    }));
  }

  private async getLogsFromRedis(filter: AuditLogFilter): Promise<AuditLogEntry[]> {
    const pattern = `audit:${filter.tenantId || this.tenantId}:${filter.appId || this.appId}:*`;
    const keys = await this.redis.keys(pattern);

    if (keys.length === 0) return [];

    const values = await this.redis.mGet(keys);
    const logs: AuditLogEntry[] = [];

    values.forEach((value: string | null) => {
      if (value) {
        try {
          const log: AuditLogEntry = JSON.parse(value);
          logs.push({
            ...log,
            timestamp: new Date(log.timestamp),
          });
        } catch (error) {
          console.error('Failed to parse Redis log entry', { error, value });
        }
      }
    });

    // Apply filters
    return logs
      .filter((log) => {
        if (filter.userId && log.userId !== filter.userId) return false;
        if (filter.action && log.action !== filter.action) return false;
        if (filter.resourceType && log.resourceType !== filter.resourceType) return false;
        if (filter.resourceId && log.resourceId !== filter.resourceId) return false;
        if (filter.severity && log.severity !== filter.severity) return false;
        if (filter.startDate && log.timestamp < filter.startDate) return false;
        if (filter.endDate && log.timestamp > filter.endDate) return false;
        return true;
      })
      .sort((a: AuditLogEntry, b: AuditLogEntry) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(filter.offset || 0, (filter.offset || 0) + (filter.limit || 100));
  }

  private async cleanupDatabase(cutoffDate: Date): Promise<void> {
    const { error } = await this.supabase
      .from('audit_logs')
      .delete()
      .lt('timestamp', cutoffDate.toISOString());

    if (error) {
      console.error('Failed to cleanup database logs', { error });
    }
  }

  private async cleanupRedis(cutoffDate: Date): Promise<void> {
    const pattern = `audit:${this.tenantId}:${this.appId}:*`;
    const keys = await this.redis.keys(pattern);

    for (const key of keys) {
      const value = await this.redis.get(key);
      if (value) {
        try {
          const log: AuditLogEntry = JSON.parse(value);
          if (log.timestamp < cutoffDate) {
            await this.redis.del(key);
          }
        } catch (error) {
          // If we can't parse the log, delete it
          await this.redis.del(key);
        }
      }
    }
  }

  private convertToCSV(logs: AuditLogEntry[]): string {
    if (logs.length === 0) return '';

    const headers = [
      'timestamp',
      'action',
      'severity',
      'userId',
      'resourceType',
      'resourceId',
      'details',
    ];
    const rows = logs.map((log) => [
      log.timestamp.toISOString(),
      log.action,
      log.severity,
      log.userId || '',
      log.resourceType || '',
      log.resourceId || '',
      JSON.stringify(log.details),
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }

  private convertToXML(logs: AuditLogEntry[]): string {
    const xmlLogs = logs
      .map(
        (log) => `
            <log>
                <timestamp>${log.timestamp.toISOString()}</timestamp>
                <action>${log.action}</action>
                <severity>${log.severity}</severity>
                <userId>${log.userId || ''}</userId>
                <resourceType>${log.resourceType || ''}</resourceType>
                <resourceId>${log.resourceId || ''}</resourceId>
                <details>${JSON.stringify(log.details)}</details>
            </log>
        `
      )
      .join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<auditLogs>
    ${xmlLogs}
</auditLogs>`;
  }

  private setupFlushTimer(): void {
    this.flushTimer = setInterval(() => {
      this.flush().catch((error) => {
        console.error('Failed to flush audit logs on timer', { error });
      });
    }, this.config.flushInterval);
  }
}
