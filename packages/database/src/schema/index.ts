import { relations } from 'drizzle-orm';
import { users } from './users';
import { tenants } from './tenants';
import { aiAuditLogs, aiValidationRules, aiGovernanceStats, aiResponses } from './ai-governance';

/**
 * Database schema relations
 */

// Users relations
export const usersRelations = relations(users, ({ one }) => ({
  tenant: one(tenants, {
    fields: [users.tenantId],
    references: [tenants.id],
  }),
}));

// Tenants relations
export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
  aiResponses: many(aiResponses),
  aiAuditLogs: many(aiAuditLogs),
  aiValidationRules: many(aiValidationRules),
  aiGovernanceStats: many(aiGovernanceStats),
}));

// AI Audit Logs relations
export const aiAuditLogsRelations = relations(aiAuditLogs, ({ one }) => ({
  user: one(users, {
    fields: [aiAuditLogs.userId],
    references: [users.id],
  }),
  tenant: one(tenants, {
    fields: [aiAuditLogs.tenantId],
    references: [tenants.id],
  }),
}));

// AI Validation Rules relations
export const aiValidationRulesRelations = relations(aiValidationRules, ({ one }) => ({
  tenant: one(tenants, {
    fields: [aiValidationRules.tenantId],
    references: [tenants.id],
  }),
}));

// AI Governance Stats relations
export const aiGovernanceStatsRelations = relations(aiGovernanceStats, ({ one }) => ({
  tenant: one(tenants, {
    fields: [aiGovernanceStats.tenantId],
    references: [tenants.id],
  }),
}));

// AI Responses relations
export const aiResponsesRelations = relations(aiResponses, ({ one }) => ({
  user: one(users, {
    fields: [aiResponses.userId],
    references: [users.id],
  }),
  tenant: one(tenants, {
    fields: [aiResponses.tenantId],
    references: [tenants.id],
  }),
}));

/**
 * Export all schemas
 */
export * from './users';
export * from './tenants';
export * from './ai-governance';

/**
 * Export all tables for Drizzle
 */
export const schema = {
  users,
  tenants,
  aiAuditLogs,
  aiValidationRules,
  aiGovernanceStats,
  aiResponses,
};

/**
 * Export all relations
 */
export const allRelations = {
  usersRelations,
  tenantsRelations,
  aiAuditLogsRelations,
  aiValidationRulesRelations,
  aiGovernanceStatsRelations,
  aiResponsesRelations,
};
