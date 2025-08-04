// AuditRetention.ts - Audit log retention management

import {
  AuditEvent,
  RetentionPolicy,
  RetentionStats,
  PolicySummary,
  RetentionRule,
} from './types/Audit.types';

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

function logSection(title: string): void {
  log(`\n=== ${title} ===`, 'blue');
}

/**
 * Audit Retention Manager
 * Handles cleanup and retention policies for audit logs
 */
export class AuditRetentionManager {
  private policies: RetentionPolicy[] = [];
  private stats: RetentionStats = {
    totalEvents: 0,
    eventsDeleted: 0,
    eventsArchived: 0,
    eventsCompressed: 0,
    storageSaved: 0,
    lastCleanup: new Date().toISOString(),
  };

  constructor() {
    log('🔧 Audit Retention Manager initialized', 'green');
  }

  /**
   * Add a retention policy
   */
  addPolicy(policy: RetentionPolicy): void {
    this.policies.push(policy);
    log(`📋 Added retention policy: ${policy.name}`, 'cyan');
  }

  /**
   * Remove events older than the specified cutoff time
   */
  cleanupOldEvents(allEvents: AuditEvent[], cutoffTime: number): AuditEvent[] {
    log(`🧹 Cleaning up events older than ${new Date(cutoffTime).toISOString()}`, 'yellow');

    const eventsToKeep = allEvents.filter((event) => {
      const eventTime = new Date(event.timestamp).getTime();
      return eventTime >= cutoffTime;
    });

    const deletedCount = allEvents.length - eventsToKeep.length;
    this.stats.eventsDeleted += deletedCount;
    this.stats.totalEvents = eventsToKeep.length;

    log(`🗑️  Deleted ${deletedCount} old events`, 'red');
    return eventsToKeep;
  }

  /**
   * Apply retention policies to events
   */
  applyRetentionPolicies(allEvents: AuditEvent[]): AuditEvent[] {
    logSection('Applying Retention Policies');

    let remainingEvents = [...allEvents];

    for (const policy of this.policies) {
      if (!policy.enabled) {
        log(`⏸️  Skipping disabled policy: ${policy.name}`, 'yellow');
        continue;
      }

      log(`🔍 Applying policy: ${policy.name}`, 'cyan');

      for (const rule of policy.rules) {
        remainingEvents = this.applyRule(remainingEvents, rule);
      }
    }

    return remainingEvents;
  }

  /**
   * Apply a single retention rule
   */
  private applyRule(events: AuditEvent[], rule: RetentionRule): AuditEvent[] {
    const cutoffTime = Date.now() - rule.threshold * this.getTimeUnitInMs(rule.unit);

    switch (rule.action) {
      case 'delete':
        return this.cleanupOldEvents(events, cutoffTime);
      case 'archive':
        return this.archiveOldEvents(events, cutoffTime);
      case 'compress':
        return this.compressOldEvents(events, cutoffTime);
      default:
        log(`⚠️  Unknown retention action: ${rule.action}`, 'yellow');
        return events;
    }
  }

  /**
   * Archive old events (placeholder implementation)
   */
  private archiveOldEvents(events: AuditEvent[], cutoffTime: number): AuditEvent[] {
    const eventsToArchive = events.filter((event) => {
      const eventTime = new Date(event.timestamp).getTime();
      return eventTime < cutoffTime;
    });

    this.stats.eventsArchived += eventsToArchive.length;
    log(`📦 Archived ${eventsToArchive.length} events`, 'blue');

    return events.filter((event) => {
      const eventTime = new Date(event.timestamp).getTime();
      return eventTime >= cutoffTime;
    });
  }

  /**
   * Compress old events (placeholder implementation)
   */
  private compressOldEvents(events: AuditEvent[], cutoffTime: number): AuditEvent[] {
    const eventsToCompress = events.filter((event) => {
      const eventTime = new Date(event.timestamp).getTime();
      return eventTime < cutoffTime;
    });

    this.stats.eventsCompressed += eventsToCompress.length;
    log(`🗜️  Compressed ${eventsToCompress.length} events`, 'magenta');

    return events; // Return all events since compression doesn't remove them
  }

  /**
   * Get time unit in milliseconds
   */
  private getTimeUnitInMs(unit: string): number {
    const units: Record<string, number> = {
      days: 24 * 60 * 60 * 1000,
      weeks: 7 * 24 * 60 * 60 * 1000,
      months: 30 * 24 * 60 * 60 * 1000,
      years: 365 * 24 * 60 * 60 * 1000,
    };

    // Ensure the unit is normalized to lowercase for matching
    const normalizedUnit = unit.toLowerCase();
    const result = units[normalizedUnit];
    return result !== undefined ? result : units['days'];
  }

  /**
   * Get retention statistics
   */
  getStats(): RetentionStats {
    return { ...this.stats };
  }

  /**
   * Get policy summary
   */
  getPolicySummary(): PolicySummary {
    const activePolicies = this.policies.filter((p) => p.enabled);
    const totalRules = this.policies.reduce((sum, p) => sum + p.rules.length, 0);

    return {
      totalPolicies: this.policies.length,
      activePolicies: activePolicies.length,
      totalRules,
      lastExecution: this.stats.lastCleanup,
      nextExecution: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Next day
    };
  }

  /**
   * Run cleanup process
   */
  async runCleanup(allEvents: AuditEvent[]): Promise<AuditEvent[]> {
    logSection('Running Audit Cleanup');

    const startTime = Date.now();
    const cleanedEvents = this.applyRetentionPolicies(allEvents);
    const cleanupTime = Date.now() - startTime;

    this.stats.lastCleanup = new Date().toISOString();

    log(`✅ Cleanup completed in ${cleanupTime}ms`, 'green');
    log(`📊 Events: ${allEvents.length} → ${cleanedEvents.length}`, 'cyan');

    return cleanedEvents;
  }
}

// Export the manager instance
export const auditRetentionManager = new AuditRetentionManager();
