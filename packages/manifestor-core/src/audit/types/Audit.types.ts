// Audit.types.ts - Type definitions for audit system

export interface AuditEvent {
  id: string;
  timestamp: string;
  userId: string;
  action: string;
  resource: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  severity?: string;
  category?: string;
  eventType?: string;
  sessionId?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}

export interface AuditLog {
  events: AuditEvent[];
  metadata: {
    version: string;
    createdAt: string;
    lastUpdated: string;
  };
}

export interface AuditFilter {
  userId?: string;
  action?: string;
  resource?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface AuditStats {
  totalEvents: number;
  uniqueUsers: number;
  actions: Record<string, number>;
  resources: Record<string, number>;
  timeRange: {
    start: string;
    end: string;
  };
}

export interface AuditQuery {
  userId?: string;
  action?: string;
  resource?: string;
  startDate?: string;
  endDate?: string;
  severity?: string[];
  category?: string[];
  eventType?: string[];
  sessionId?: string;
  limit?: number;
  offset?: number;
}

export interface AuditStorageConfig {
  maxEvents: number;
  retentionDays: number;
  compressionEnabled: boolean;
  backupEnabled: boolean;
  backupInterval: number;
}

export interface AuditHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  totalEvents: number;
  storageSize: number;
  lastBackup: string;
  errors: string[];
}

export interface RetentionPolicy {
  id: string;
  name: string;
  description: string;
  rules: RetentionRule[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RetentionRule {
  id: string;
  condition: string;
  action: 'delete' | 'archive' | 'compress';
  threshold: number;
  unit: 'days' | 'weeks' | 'months' | 'years';
}

export interface RetentionStats {
  totalEvents: number;
  eventsDeleted: number;
  eventsArchived: number;
  eventsCompressed: number;
  storageSaved: number;
  lastCleanup: string;
}

export interface PolicySummary {
  totalPolicies: number;
  activePolicies: number;
  totalRules: number;
  lastExecution: string;
  nextExecution: string;
}
