// AuditStorage.ts - Audit log storage management

import { AuditEvent, AuditQuery, AuditStorageConfig, AuditHealth } from './types/Audit.types';

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function log(message: string, color: keyof typeof colors = 'reset'): void {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Audit Storage Manager
 * Handles storage and retrieval of audit events
 */
export class AuditStorageManager {
  private events: AuditEvent[] = [];
  private config: AuditStorageConfig = {
    maxEvents: 10000,
    retentionDays: 90,
    compressionEnabled: false,
    backupEnabled: false,
    backupInterval: 24 * 60 * 60 * 1000, // 24 hours
  };

  constructor(config?: Partial<AuditStorageConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
    log('🔧 Audit Storage Manager initialized', 'green');
  }

  /**
   * Add a new audit event
   */
  addEvent(event: Omit<AuditEvent, 'id' | 'timestamp'>): AuditEvent {
    const newEvent: AuditEvent = {
      ...event,
      id: this.generateId(),
      timestamp: new Date().toISOString(),
    };

    this.events.push(newEvent);

    // Enforce max events limit
    if (this.events.length > this.config.maxEvents) {
      this.events = this.events.slice(-this.config.maxEvents);
    }

    log(`📝 Added audit event: ${newEvent.action}`, 'cyan');
    return newEvent;
  }

  /**
   * Query audit events
   */
  query(query: AuditQuery): AuditEvent[] {
    log(`🔍 Querying audit events with filters`, 'blue');

    return this.events.filter((event) => {
      // User filter
      if (query.userId && event.userId !== query.userId) {
        return false;
      }

      // Action filter
      if (query.action && event.action !== query.action) {
        return false;
      }

      // Resource filter
      if (query.resource && event.resource !== query.resource) {
        return false;
      }

      // Date range filter
      if (query.startDate || query.endDate) {
        const eventTime = new Date(event.timestamp).getTime();

        if (query.startDate) {
          const startTime = new Date(query.startDate).getTime();
          if (eventTime < startTime) return false;
        }

        if (query.endDate) {
          const endTime = new Date(query.endDate).getTime();
          if (eventTime > endTime) return false;
        }
      }

      // Severity filter
      if (query.severity && event.severity && !query.severity.includes(event.severity)) {
        return false;
      }

      // Category filter
      if (query.category && event.category && !query.category.includes(event.category)) {
        return false;
      }

      // Event type filter
      if (query.eventType && event.eventType && !query.eventType.includes(event.eventType)) {
        return false;
      }

      // Session ID filter
      if (query.sessionId && event.sessionId && event.sessionId !== query.sessionId) {
        return false;
      }

      return true;
    });
  }

  /**
   * Get audit statistics
   */
  getStats(): any {
    const eventsBySeverity: Record<string, number> = {};
    const eventsByCategory: Record<string, number> = {};
    const eventsByType: Record<string, number> = {};

    this.events.forEach((event) => {
      if (event.severity) {
        eventsBySeverity[event.severity] = (eventsBySeverity[event.severity] || 0) + 1;
      }

      if (event.category) {
        eventsByCategory[event.category] = (eventsByCategory[event.category] || 0) + 1;
      }

      if (event.eventType) {
        eventsByType[event.eventType] = (eventsByType[event.eventType] || 0) + 1;
      }
    });

    const uniqueUsers = new Set(this.events.map((e) => e.userId)).size;
    const actions = this.events.reduce(
      (acc, event) => {
        acc[event.action] = (acc[event.action] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const resources = this.events.reduce(
      (acc, event) => {
        acc[event.resource] = (acc[event.resource] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    return {
      totalEvents: this.events.length,
      uniqueUsers,
      actions,
      resources,
      timeRange: {
        start:
          this.events.length > 0 && this.events[0]
            ? this.events[0].timestamp
            : new Date().toISOString(),
        end:
          this.events.length > 0 && this.events[this.events.length - 1]
            ? this.events[this.events.length - 1].timestamp
            : new Date().toISOString(),
      },
      eventsBySeverity,
      eventsByCategory,
      eventsByType,
    };
  }

  /**
   * Get health status
   */
  getHealth(): AuditHealth {
    const stats = this.getStats();
    const storageSize = this.events.length * 1024; // Rough estimate: 1KB per event

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    const errors: string[] = [];

    // Check if storage is near capacity
    if (this.events.length > this.config.maxEvents * 0.9) {
      status = 'degraded';
      errors.push('Storage near capacity limit');
    }

    // Check if events are too old
    const cutoffDate = new Date(Date.now() - this.config.retentionDays * 24 * 60 * 60 * 1000);
    const oldEvents = this.events.filter((e) => new Date(e.timestamp) < cutoffDate);
    if (oldEvents.length > 0) {
      status = 'degraded';
      errors.push(`${oldEvents.length} events exceed retention period`);
    }

    return {
      status,
      totalEvents: stats.totalEvents,
      storageSize,
      lastBackup: new Date().toISOString(), // Placeholder
      errors,
    };
  }

  /**
   * Clear old events
   */
  clearOldEvents(daysOld: number): number {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
    const initialCount = this.events.length;

    this.events = this.events.filter((e) => new Date(e.timestamp) >= cutoffDate);

    const deletedCount = initialCount - this.events.length;
    log(`🗑️  Cleared ${deletedCount} old events`, 'red');

    return deletedCount;
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export the manager instance
export const auditStorageManager = new AuditStorageManager();
