import { z } from 'zod';

// Crash Detection Types
export const CrashReportSchema = z.object({
  appId: z.string(),
  timestamp: z.date(),
  error: z.string(),
  stackTrace: z.string().optional(),
  context: z.record(z.unknown()).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  recoveryAttempted: z.boolean().default(false),
  recoverySuccessful: z.boolean().default(false),
});

export const CrashPatternSchema = z.object({
  pattern: z.string(),
  frequency: z.number(),
  lastOccurrence: z.date(),
  apps: z.array(z.string()),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
});

export type CrashReport = z.infer<typeof CrashReportSchema>;
export type CrashPattern = z.infer<typeof CrashPatternSchema>;

// Rate Limiting Types
export const RateLimitConfigSchema = z.object({
  windowMs: z.number().positive(),
  maxRequests: z.number().positive(),
  skipSuccessfulRequests: z.boolean().default(false),
  skipFailedRequests: z.boolean().default(false),
  keyGenerator: z.function().optional(),
  handler: z.function().optional(),
});

export const RateLimitInfoSchema = z.object({
  limit: z.number(),
  current: z.number(),
  remaining: z.number(),
  resetTime: z.date(),
  retryAfter: z.number().optional(),
});

export type RateLimitConfig = z.infer<typeof RateLimitConfigSchema>;
export type RateLimitInfo = z.infer<typeof RateLimitInfoSchema>;

// Error Classification Types
export const ErrorCategorySchema = z.enum([
  'validation',
  'authentication',
  'authorization',
  'resource',
  'network',
  'database',
  'external_service',
  'internal',
  'unknown',
]);

export const ErrorClassificationSchema = z.object({
  category: ErrorCategorySchema,
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  userActionable: z.boolean(),
  retryable: z.boolean(),
  suggestions: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
});

export const ClassifiedErrorSchema = z.object({
  originalError: z.unknown(),
  classification: ErrorClassificationSchema,
  timestamp: z.date(),
  context: z.record(z.unknown()).optional(),
});

export type ErrorCategory = z.infer<typeof ErrorCategorySchema>;
export type ErrorClassification = z.infer<typeof ErrorClassificationSchema>;
export type ClassifiedError = z.infer<typeof ClassifiedErrorSchema>;

// Runtime Protection Configuration
export const RuntimeProtectionConfigSchema = z.object({
  crashDetection: z.object({
    enabled: z.boolean().default(true),
    maxCrashesPerHour: z.number().positive().default(10),
    recoveryTimeout: z.number().positive().default(30000),
    patternDetection: z.boolean().default(true),
  }),
  rateLimiting: z.object({
    enabled: z.boolean().default(true),
    defaultLimit: z.number().positive().default(100),
    defaultWindow: z.number().positive().default(60000),
  }),
  errorClassification: z.object({
    enabled: z.boolean().default(true),
    autoRetry: z.boolean().default(false),
    maxRetries: z.number().positive().default(3),
  }),
  monitoring: z.object({
    enabled: z.boolean().default(true),
    metricsInterval: z.number().positive().default(60000),
    alertThreshold: z.number().positive().default(0.8),
  }),
});

export type RuntimeProtectionConfig = z.infer<typeof RuntimeProtectionConfigSchema>;

// Protection Events
export const ProtectionEventSchema = z.object({
  type: z.enum(['crash', 'rate_limit_exceeded', 'error_classified', 'recovery_attempted']),
  appId: z.string(),
  timestamp: z.date(),
  data: z.record(z.unknown()),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
});

export type ProtectionEvent = z.infer<typeof ProtectionEventSchema>;

// Recovery Strategies
export const RecoveryStrategySchema = z.enum([
  'restart',
  'rollback',
  'circuit_breaker',
  'graceful_degradation',
  'fallback',
]);

export type RecoveryStrategy = z.infer<typeof RecoveryStrategySchema>;

// Performance Metrics
export const PerformanceMetricSchema = z.object({
  appId: z.string(),
  timestamp: z.date(),
  cpuUsage: z.number().min(0).max(100),
  memoryUsage: z.number().min(0),
  responseTime: z.number().min(0),
  errorRate: z.number().min(0).max(1),
  throughput: z.number().min(0),
});

export type PerformanceMetric = z.infer<typeof PerformanceMetricSchema>;
