// Database connection and configuration
export * from './connection';

// Schema exports
export * from './schema';

// Repository exports
export { UsersRepository } from './repositories/users';

// Re-export types for convenience
export type {
  User,
  NewUser,
  UpdateUser,
  Tenant,
  NewTenant,
  UpdateTenant,
  AiQuery,
  NewAiQuery,
  AiResponse,
  NewAiResponse,
  AiAuditLog,
  NewAiAuditLog,
  AiValidationRule,
  NewAiValidationRule,
} from './schema';
