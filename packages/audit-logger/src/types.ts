import { z } from 'zod';

// Audit Log Entry Schema
export const AuditLogEntrySchema = z.object({
  logId: z.string().uuid().optional(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid().optional(),
  appId: z.string().optional(),
  action: z.string(),
  resourceType: z.string().optional(),
  resourceId: z.string().uuid().optional(),
  details: z.record(z.unknown()).default({}),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().optional(),
  severity: z.enum(['info', 'warning', 'error', 'critical']).default('info'),
  timestamp: z.date().default(() => new Date()),
});

export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

// Audit Log Filter Schema
export const AuditLogFilterSchema = z.object({
  tenantId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  appId: z.string().optional(),
  action: z.string().optional(),
  resourceType: z.string().optional(),
  resourceId: z.string().uuid().optional(),
  severity: z.enum(['info', 'warning', 'error', 'critical']).optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  limit: z.number().positive().max(1000).default(100),
  offset: z.number().nonnegative().default(0),
});

export type AuditLogFilter = z.infer<typeof AuditLogFilterSchema>;

// Audit Log Query Schema
export const AuditLogQuerySchema = z.object({
  filter: AuditLogFilterSchema,
  sortBy: z.enum(['timestamp', 'action', 'severity']).default('timestamp'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type AuditLogQuery = z.infer<typeof AuditLogQuerySchema>;

// Audit Log Summary Schema
export const AuditLogSummarySchema = z.object({
  totalLogs: z.number(),
  logsByAction: z.record(z.number()),
  logsBySeverity: z.record(z.number()),
  logsByApp: z.record(z.number()),
  recentViolations: z.array(AuditLogEntrySchema),
  averageResponseTime: z.number().optional(),
});

export type AuditLogSummary = z.infer<typeof AuditLogSummarySchema>;

// Audit Log Configuration Schema
export const AuditLoggerConfigSchema = z.object({
  enableDatabaseLogging: z.boolean().default(true),
  enableRedisLogging: z.boolean().default(true),
  enableConsoleLogging: z.boolean().default(false),
  retentionDays: z.number().positive().default(90),
  batchSize: z.number().positive().default(100),
  flushInterval: z.number().positive().default(5000),
  maxLogSize: z
    .number()
    .positive()
    .default(1024 * 1024), // 1MB
});

export type AuditLoggerConfig = z.infer<typeof AuditLoggerConfigSchema>;

// Audit Log Export Schema
export const AuditLogExportSchema = z.object({
  format: z.enum(['json', 'csv', 'xml']).default('json'),
  filter: AuditLogFilterSchema,
  includeMetadata: z.boolean().default(true),
});

export type AuditLogExport = z.infer<typeof AuditLogExportSchema>;
