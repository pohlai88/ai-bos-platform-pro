// AuditLogger.ts - Audit logging system

import { AuditEvent, AuditQuery, AuditHealth } from './types/Audit.types';
import { auditStorageManager } from './AuditStorage';
import { auditRetentionManager } from './AuditRetention';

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

// Audit configuration interface
export interface AuditConfig {
  enabled: boolean;
  correlationIdEnabled: boolean;
  includeMetadata: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  maxEvents: number;
  retentionDays: number;
}

// Audit metrics interface
export interface AuditMetrics {
  totalEvents: number;
  eventsBySeverity: Record<string, number>;
  eventsByCategory: Record<string, number>;
  eventsByType: Record<string, number>;
  averageLatency: number;
  errorRate: number;
}

// Audit severity levels
export enum AuditSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// Audit categories
export enum AuditCategory {
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  DATA_ACCESS = 'data_access',
  SYSTEM = 'system',
  USER_ACTION = 'user_action',
  SECURITY = 'security',
}

// Audit event types
export enum AuditEventType {
  LOGIN = 'login',
  LOGOUT = 'logout',
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  ERROR = 'error',
  WARNING = 'warning',
}

/**
 * Audit Logger
 * Handles audit event logging and management
 */
export class AuditLogger {
  private config: AuditConfig = {
    enabled: true,
    correlationIdEnabled: true,
    includeMetadata: true,
    logLevel: 'info',
    maxEvents: 10000,
    retentionDays: 90,
  };

  private metrics: AuditMetrics = {
    totalEvents: 0,
    eventsBySeverity: {},
    eventsByCategory: {},
    eventsByType: {},
    averageLatency: 0,
    errorRate: 0,
  };

  constructor(config?: Partial<AuditConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
    log('🔧 Audit Logger initialized', 'green');
  }

  /**
   * Log an audit event
   */
  async logEvent(event: Partial<AuditEvent>): Promise<AuditEvent> {
    if (!this.config.enabled) {
      throw new Error('Audit logging is disabled');
    }

    const startTime = Date.now();

    try {
      // Process the event
      const processedEvent = this.processEvent(event);

      // Add correlation ID if enabled
      if (this.config.correlationIdEnabled && !processedEvent.correlationId) {
        processedEvent.correlationId = this.generateCorrelationId();
      }

      // Add metadata if enabled
      if (this.config.includeMetadata && !processedEvent.metadata) {
        processedEvent.metadata = {
          timestamp: new Date().toISOString(),
          source: 'audit-logger',
          version: '1.0.0',
        };
      }

      // Store the event
      const storedEvent = auditStorageManager.addEvent(processedEvent);

      // Update metrics
      this.updateMetrics(storedEvent, Date.now() - startTime);

      log(`📝 Logged audit event: ${storedEvent.action}`, 'cyan');
      return storedEvent;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      log(`❌ Failed to log audit event: ${errorMessage}`, 'red');
      throw error;
    }
  }

  /**
   * Process an audit event
   */
  private processEvent(event: Partial<AuditEvent>): Omit<AuditEvent, 'id' | 'timestamp'> {
    // Validate required fields
    if (!event.userId) {
      throw new Error('User ID is required for audit events');
    }

    if (!event.action) {
      throw new Error('Action is required for audit events');
    }

    if (!event.resource) {
      throw new Error('Resource is required for audit events');
    }

    return {
      userId: event.userId,
      action: event.action,
      resource: event.resource,
      details: event.details || {},
      ipAddress: event.ipAddress || undefined,
      userAgent: event.userAgent || undefined,
      severity: event.severity || undefined,
      category: event.category || undefined,
      eventType: event.eventType || undefined,
      sessionId: event.sessionId || undefined,
      correlationId: event.correlationId || undefined,
      metadata: event.metadata || undefined,
    };
  }

  /**
   * Query audit events
   */
  async queryEvents(query: AuditQuery): Promise<AuditEvent[]> {
    log(`🔍 Querying audit events`, 'blue');
    return auditStorageManager.query(query);
  }

  /**
   * Get audit statistics
   */
  async getStats(): Promise<AuditMetrics> {
    const storageStats = auditStorageManager.getStats();

    this.metrics = {
      totalEvents: storageStats.totalEvents,
      eventsBySeverity: storageStats.eventsBySeverity || {},
      eventsByCategory: storageStats.eventsByCategory || {},
      eventsByType: storageStats.eventsByType || {},
      averageLatency: this.metrics.averageLatency,
      errorRate: this.metrics.errorRate,
    };

    return { ...this.metrics };
  }

  /**
   * Get health status
   */
  async getHealth(): Promise<AuditHealth> {
    return auditStorageManager.getHealth();
  }

  /**
   * Run cleanup
   */
  async runCleanup(): Promise<void> {
    logSection('Running Audit Cleanup');

    const allEvents = auditStorageManager.query({});
    const cleanedEvents = await auditRetentionManager.runCleanup(allEvents);

    log(`✅ Cleanup completed: ${allEvents.length} → ${cleanedEvents.length} events`, 'green');
  }

  /**
   * Update metrics
   */
  private updateMetrics(event: AuditEvent, latency: number): void {
    this.metrics.totalEvents++;

    // Update severity metrics
    if (event.severity) {
      this.metrics.eventsBySeverity[event.severity] =
        (this.metrics.eventsBySeverity[event.severity] || 0) + 1;
    }

    // Update category metrics
    if (event.category) {
      this.metrics.eventsByCategory[event.category] =
        (this.metrics.eventsByCategory[event.category] || 0) + 1;
    }

    // Update type metrics
    if (event.eventType) {
      this.metrics.eventsByType[event.eventType] =
        (this.metrics.eventsByType[event.eventType] || 0) + 1;
    }

    // Update average latency
    this.metrics.averageLatency =
      (this.metrics.averageLatency * (this.metrics.totalEvents - 1) + latency) /
      this.metrics.totalEvents;
  }

  /**
   * Generate correlation ID
   */
  private generateCorrelationId(): string {
    return `corr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<AuditConfig>): void {
    this.config = { ...this.config, ...newConfig };
    log(`⚙️  Updated audit configuration`, 'yellow');
  }

  /**
   * Get configuration
   */
  getConfig(): AuditConfig {
    return { ...this.config };
  }
}

/**
 * Audit Event Builder
 * Fluent interface for building audit events
 */
export class AuditEventBuilder {
  private event: Partial<AuditEvent> = {};

  constructor(userId: string, action: string, resource: string) {
    this.event = {
      userId,
      action,
      resource,
      details: {},
      timestamp: new Date().toISOString(),
    };
  }

  withDetails(details: Record<string, unknown>): AuditEventBuilder {
    this.event.details = { ...this.event.details, ...details };
    return this;
  }

  withSeverity(severity: string): AuditEventBuilder {
    this.event.severity = severity;
    return this;
  }

  withCategory(category: string): AuditEventBuilder {
    this.event.category = category;
    return this;
  }

  withEventType(eventType: string): AuditEventBuilder {
    this.event.eventType = eventType;
    return this;
  }

  withSessionId(sessionId: string): AuditEventBuilder {
    this.event.sessionId = sessionId;
    return this;
  }

  withIpAddress(ipAddress: string): AuditEventBuilder {
    this.event.ipAddress = ipAddress;
    return this;
  }

  withUserAgent(userAgent: string): AuditEventBuilder {
    this.event.userAgent = userAgent;
    return this;
  }

  withMetadata(metadata: Record<string, unknown>): AuditEventBuilder {
    this.event.metadata = metadata;
    return this;
  }

  withCorrelationId(correlationId: string): AuditEventBuilder {
    this.event.correlationId = correlationId;
    return this;
  }

  build(): Partial<AuditEvent> {
    return { ...this.event };
  }
}

// Export the logger instance
export const auditLogger = new AuditLogger();
