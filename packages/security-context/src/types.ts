import { z } from 'zod';

// Quota Limits Schema
export const QuotaLimitsSchema = z.object({
  maxMemory: z.string().regex(/^\d+MB$/),
  maxCpu: z.string().regex(/^\d+%$/),
  maxApiCalls: z.number().positive(),
  maxStorage: z.string().regex(/^\d+MB$/),
  maxConcurrentRequests: z.number().positive().optional(),
  maxFileSize: z
    .string()
    .regex(/^\d+MB$/)
    .optional(),
});

export type QuotaLimits = z.infer<typeof QuotaLimitsSchema>;

// Performance Metrics Schema
export const PerformanceMetricSchema = z.object({
  cpu: z.number().min(0).max(100),
  memory: z.number().positive(),
  apiCalls: z.number().nonnegative(),
  storage: z.number().nonnegative(),
  timestamp: z.date(),
});

export type PerformanceMetric = z.infer<typeof PerformanceMetricSchema>;

// Usage Tracking Schema
export const UsageTrackerSchema = z.object({
  apiCalls: z.number().nonnegative(),
  memory: z.number().nonnegative(),
  storage: z.number().nonnegative(),
  cpu: z.number().min(0).max(100),
  lastReset: z.date(),
});

export type UsageTracker = z.infer<typeof UsageTrackerSchema>;

// Permission Schema
export const PermissionSchema = z.object({
  resource: z.string(),
  action: z.string(),
  granted: z.boolean(),
  timestamp: z.date(),
});

export type Permission = z.infer<typeof PermissionSchema>;

// Security Context Schema
export const SecurityContextSchema = z.object({
  appId: z.string(),
  tenantId: z.string(),
  permissions: z.array(PermissionSchema),
  quotaLimits: QuotaLimitsSchema,
  currentUsage: UsageTrackerSchema,
  isActive: z.boolean(),
});

export type SecurityContext = z.infer<typeof SecurityContextSchema>;

// Error Types
export class QuotaExceededError extends Error {
  constructor(operation: string) {
    super(`Quota exceeded for operation: ${operation}`);
    this.name = 'QuotaExceededError';
  }
}

export class PermissionDeniedError extends Error {
  constructor(resource: string, action: string) {
    super(`Permission denied: ${action} on ${resource}`);
    this.name = 'PermissionDeniedError';
  }
}

export class SecurityViolationError extends Error {
  constructor(violation: string) {
    super(`Security violation: ${violation}`);
    this.name = 'SecurityViolationError';
  }
}
