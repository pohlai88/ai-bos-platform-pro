import { z } from 'zod';

// 🎯 BASE SCHEMAS - FOUNDATION FOR TYPE SAFETY

/**
 * Base API Response Schema
 * Provides type-safe structure for all API responses
 */
export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
  timestamp: z.string().datetime({ offset: true }).optional(),
  requestId: z.string().uuid().optional(),
});

export type ApiResponse = z.infer<typeof ApiResponseSchema>;

/**
 * Error Response Schema
 * Standardized error structure
 */
export const ErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.string().min(1, 'Error message cannot be empty'),
  code: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.string().datetime({ offset: true }),
  requestId: z.string().uuid().optional(),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

/**
 * Success Response Schema
 * Standardized success structure
 */
export const SuccessResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.literal(true),
    data: dataSchema,
    timestamp: z.string().datetime({ offset: true }),
    requestId: z.string().uuid().optional(),
  });

export type SuccessResponse<T> = {
  success: true;
  data: T;
  timestamp: string;
  requestId?: string;
};

/**
 * User Schema
 * Core user data structure
 */
export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(['admin', 'user', 'guest']),
  permissions: z.array(z.string()).default([]),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  isActive: z.boolean().default(true),
});

export type User = z.infer<typeof UserSchema>;

/**
 * Manifest Schema
 * Core manifest structure for the manifestor system
 */
export const ManifestSchema = z.object({
  id: z.string().uuid(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  type: z.enum(['ui', 'logic', 'security', 'workflow']),
  metadata: z.object({
    name: z.string(),
    description: z.string().optional(),
    author: z.string().optional(),
    tags: z.array(z.string()).default([]),
  }),
  config: z.record(z.string(), z.unknown()).default({}),
  permissions: z.array(z.string()).default([]),
  enabled: z.boolean().default(true),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type Manifest = z.infer<typeof ManifestSchema>;

/**
 * Audit Event Schema
 * Standardized audit logging structure
 */
export const AuditEventSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  action: z.string().min(1, 'Action cannot be empty'),
  resource: z.string().min(1, 'Resource cannot be empty'),
  resourceId: z.string().optional(),
  details: z.record(z.string(), z.unknown()).default({}),
  timestamp: z.string().datetime({ offset: true }),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  success: z.boolean(),
  errorMessage: z.string().optional(),
});

export type AuditEvent = z.infer<typeof AuditEventSchema>;

/**
 * Telemetry Event Schema
 * Standardized telemetry data structure
 */
export const TelemetryEventSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['metric', 'log', 'error', 'performance']),
  name: z.string().min(1, 'Name cannot be empty'),
  value: z.number().optional(),
  tags: z.record(z.string(), z.string()).default({}),
  timestamp: z.string().datetime({ offset: true }),
  userId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export type TelemetryEvent = z.infer<typeof TelemetryEventSchema>;

/**
 * Health Check Schema
 * System health monitoring structure
 */
export const HealthCheckSchema = z.object({
  status: z.enum(['healthy', 'degraded', 'unhealthy']),
  timestamp: z.string().datetime({ offset: true }),
  checks: z.record(
    z.string(),
    z.object({
      status: z.enum(['healthy', 'degraded', 'unhealthy']),
      responseTime: z.number().optional(),
      error: z.string().optional(),
    })
  ),
  version: z.string().min(1, 'Version cannot be empty'),
  uptime: z.number(),
  memory: z
    .object({
      used: z.number(),
      total: z.number(),
      percentage: z.number(),
    })
    .optional(),
});

export type HealthCheck = z.infer<typeof HealthCheckSchema>;

/**
 * Validation Helper Functions
 * Type-safe validation utilities
 */
export const validateApiResponse = (data: unknown): ApiResponse => {
  return ApiResponseSchema.parse(data);
};

export const validateUser = (data: unknown): User => {
  return UserSchema.parse(data);
};

export const validateManifest = (data: unknown): Manifest => {
  return ManifestSchema.parse(data);
};

export const validateAuditEvent = (data: unknown): AuditEvent => {
  return AuditEventSchema.parse(data);
};

export const validateTelemetryEvent = (data: unknown): TelemetryEvent => {
  return TelemetryEventSchema.parse(data);
};

export const validateHealthCheck = (data: unknown): HealthCheck => {
  return HealthCheckSchema.parse(data);
};

/**
 * Safe Type Guards
 * Runtime type checking without throwing
 */
export const isApiResponse = (data: unknown): data is ApiResponse => {
  return ApiResponseSchema.safeParse(data).success;
};

export const isUser = (data: unknown): data is User => {
  return UserSchema.safeParse(data).success;
};

export const isManifest = (data: unknown): data is Manifest => {
  return ManifestSchema.safeParse(data).success;
};

export const isAuditEvent = (data: unknown): data is AuditEvent => {
  return AuditEventSchema.safeParse(data).success;
};

export const isTelemetryEvent = (data: unknown): data is TelemetryEvent => {
  return TelemetryEventSchema.safeParse(data).success;
};

export const isHealthCheck = (data: unknown): data is HealthCheck => {
  return HealthCheckSchema.safeParse(data).success;
};
