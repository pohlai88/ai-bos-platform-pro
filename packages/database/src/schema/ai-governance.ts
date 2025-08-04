import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  jsonb,
  index,
  integer,
  decimal,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

/**
 * AI Queries table schema
 */
export const aiQueries = pgTable(
  'ai_queries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    tenantId: uuid('tenant_id').notNull(),
    query: text('query').notNull(),
    context: jsonb('context').$type<Record<string, unknown>>().default({}),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}),
    status: varchar('status', { length: 50 }).notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (table) => ({
    userIdx: index('ai_queries_user_idx').on(table.userId),
    tenantIdx: index('ai_queries_tenant_idx').on(table.tenantId),
    statusIdx: index('ai_queries_status_idx').on(table.status),
    createdAtIdx: index('ai_queries_created_at_idx').on(table.createdAt),
  })
);

/**
 * AI Responses table schema
 */
export const aiResponses = pgTable(
  'ai_responses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    queryId: uuid('query_id').notNull(),
    userId: uuid('user_id').notNull(),
    tenantId: uuid('tenant_id').notNull(),
    content: text('content').notNull(),
    confidence: decimal('confidence', { precision: 3, scale: 2 }).notNull().default('0.8'),
    sources: jsonb('sources').$type<string[]>().default([]),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}),
    validationStatus: varchar('validation_status', { length: 50 }).notNull().default('pending'),
    validationErrors: jsonb('validation_errors').$type<string[]>().default([]),
    validationWarnings: jsonb('validation_warnings').$type<string[]>().default([]),
    compliance: jsonb('compliance').$type<Record<string, boolean>>().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    validatedAt: timestamp('validated_at', { withTimezone: true }),
  },
  (table) => ({
    queryIdx: index('ai_responses_query_idx').on(table.queryId),
    userIdx: index('ai_responses_user_idx').on(table.userId),
    tenantIdx: index('ai_responses_tenant_idx').on(table.tenantId),
    validationStatusIdx: index('ai_responses_validation_status_idx').on(table.validationStatus),
    createdAtIdx: index('ai_responses_created_at_idx').on(table.createdAt),
  })
);

/**
 * AI Audit Logs table schema
 */
export const aiAuditLogs = pgTable(
  'ai_audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    tenantId: uuid('tenant_id').notNull(),
    queryId: uuid('query_id'),
    responseId: uuid('response_id'),
    action: varchar('action', { length: 100 }).notNull(),
    resource: varchar('resource', { length: 100 }).notNull(),
    resourceId: uuid('resource_id'),
    details: jsonb('details').$type<Record<string, unknown>>().default({}),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    success: boolean('success').notNull().default(true),
    errorMessage: text('error_message'),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('ai_audit_logs_user_idx').on(table.userId),
    tenantIdx: index('ai_audit_logs_tenant_idx').on(table.tenantId),
    queryIdx: index('ai_audit_logs_query_idx').on(table.queryId),
    responseIdx: index('ai_audit_logs_response_idx').on(table.responseId),
    actionIdx: index('ai_audit_logs_action_idx').on(table.action),
    resourceIdx: index('ai_audit_logs_resource_idx').on(table.resource),
    timestampIdx: index('ai_audit_logs_timestamp_idx').on(table.timestamp),
  })
);

/**
 * AI Validation Rules table schema
 */
export const aiValidationRules = pgTable(
  'ai_validation_rules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    rules: jsonb('rules')
      .$type<{
        maxResponseLength: number;
        minConfidence: number;
        requiredSources: boolean;
        prohibitedContent: string[];
        allowedDomains: string[];
        contentFilters: string[];
      }>()
      .notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index('ai_validation_rules_tenant_idx').on(table.tenantId),
    nameIdx: index('ai_validation_rules_name_idx').on(table.name),
    activeIdx: index('ai_validation_rules_active_idx').on(table.isActive),
  })
);

/**
 * AI Governance Stats table schema
 */
export const aiGovernanceStats = pgTable(
  'ai_governance_stats',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id').notNull(),
    date: timestamp('date', { withTimezone: true }).notNull(),
    totalQueries: integer('total_queries').notNull().default(0),
    totalResponses: integer('total_responses').notNull().default(0),
    validResponses: integer('valid_responses').notNull().default(0),
    invalidResponses: integer('invalid_responses').notNull().default(0),
    blockedQueries: integer('blocked_queries').notNull().default(0),
    averageConfidence: decimal('average_confidence', { precision: 3, scale: 2 })
      .notNull()
      .default('0.0'),
    complianceRate: decimal('compliance_rate', { precision: 5, scale: 2 }).notNull().default('0.0'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantIdx: index('ai_governance_stats_tenant_idx').on(table.tenantId),
    dateIdx: index('ai_governance_stats_date_idx').on(table.date),
  })
);

/**
 * Schema definitions for AI Queries
 */
export const insertAiQuerySchema = createInsertSchema(aiQueries, {
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  query: z.string().min(1),
  context: z.record(z.string(), z.unknown()).default({}),
  metadata: z.record(z.string(), z.unknown()).default({}),
  status: z.enum(['pending', 'processing', 'completed', 'failed']),
});

export const selectAiQuerySchema = createSelectSchema(aiQueries, {
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  query: z.string().min(1),
  context: z.record(z.string(), z.unknown()).default({}),
  metadata: z.record(z.string(), z.unknown()).default({}),
  status: z.enum(['pending', 'processing', 'completed', 'failed']),
  createdAt: z.string().datetime({ offset: true }),
  processedAt: z.string().datetime({ offset: true }).nullable(),
});

/**
 * Schema definitions for AI Responses
 */
export const insertAiResponseSchema = createInsertSchema(aiResponses, {
  queryId: z.string().uuid(),
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  content: z.string().min(1),
  confidence: z.number().min(0).max(1),
  sources: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  validationStatus: z.enum(['pending', 'valid', 'invalid', 'blocked']),
  validationErrors: z.array(z.string()).default([]),
  validationWarnings: z.array(z.string()).default([]),
  compliance: z.record(z.string(), z.boolean()).default({}),
});

export const selectAiResponseSchema = createSelectSchema(aiResponses, {
  queryId: z.string().uuid(),
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  content: z.string().min(1),
  confidence: z.number().min(0).max(1),
  sources: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  validationStatus: z.enum(['pending', 'valid', 'invalid', 'blocked']),
  validationErrors: z.array(z.string()).default([]),
  validationWarnings: z.array(z.string()).default([]),
  compliance: z.record(z.string(), z.boolean()).default({}),
  createdAt: z.string().datetime({ offset: true }),
  validatedAt: z.string().datetime({ offset: true }).nullable(),
});

/**
 * Schema definitions for AI Audit Logs
 */
export const insertAiAuditLogSchema = createInsertSchema(aiAuditLogs, {
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  queryId: z.string().uuid().optional(),
  responseId: z.string().uuid().optional(),
  action: z.string().min(1),
  resource: z.string().min(1),
  resourceId: z.string().uuid().optional(),
  details: z.record(z.string(), z.unknown()).default({}),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  success: z.boolean().default(true),
  errorMessage: z.string().optional(),
});

export const selectAiAuditLogSchema = createSelectSchema(aiAuditLogs, {
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  queryId: z.string().uuid().nullable(),
  responseId: z.string().uuid().nullable(),
  action: z.string().min(1),
  resource: z.string().min(1),
  resourceId: z.string().uuid().nullable(),
  details: z.record(z.string(), z.unknown()).default({}),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  success: z.boolean(),
  errorMessage: z.string().nullable(),
  timestamp: z.string().datetime({ offset: true }),
});

/**
 * Schema definitions for AI Validation Rules
 */
export const insertAiValidationRuleSchema = createInsertSchema(aiValidationRules, {
  tenantId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  rules: z.object({
    maxResponseLength: z.number().positive(),
    minConfidence: z.number().min(0).max(1),
    requiredSources: z.boolean(),
    prohibitedContent: z.array(z.string()),
    allowedDomains: z.array(z.string()),
    contentFilters: z.array(z.string()),
  }),
  isActive: z.boolean().default(true),
});

export const selectAiValidationRuleSchema = createSelectSchema(aiValidationRules, {
  tenantId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().nullable(),
  rules: z.object({
    maxResponseLength: z.number().positive(),
    minConfidence: z.number().min(0).max(1),
    requiredSources: z.boolean(),
    prohibitedContent: z.array(z.string()),
    allowedDomains: z.array(z.string()),
    contentFilters: z.array(z.string()),
  }),
  isActive: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

/**
 * Type definitions
 */
export type AiQuery = z.infer<typeof selectAiQuerySchema>;
export type NewAiQuery = z.infer<typeof insertAiQuerySchema>;
export type AiResponse = z.infer<typeof selectAiResponseSchema>;
export type NewAiResponse = z.infer<typeof insertAiResponseSchema>;
export type AiAuditLog = z.infer<typeof selectAiAuditLogSchema>;
export type NewAiAuditLog = z.infer<typeof insertAiAuditLogSchema>;
export type AiValidationRule = z.infer<typeof selectAiValidationRuleSchema>;
export type NewAiValidationRule = z.infer<typeof insertAiValidationRuleSchema>;
