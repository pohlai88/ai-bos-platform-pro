import { z } from 'zod';

/**
 * User validation schemas
 * Migrated from LegacyShare with improvements for AI-BOS
 */

const EmailSchema = z
  .string()
  .email()
  .transform((val) => val.toLowerCase().trim());

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: EmailSchema,
  name: z.string().min(1, 'Name cannot be empty').max(100),
  role: z.enum(['admin', 'owner', 'manager', 'editor', 'viewer', 'guest']),
  permissions: z.array(z.string().min(1, 'Permission cannot be empty')).optional(),
  tenantId: z.string().uuid().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});

export const CreateUserSchema = z.object({
  email: EmailSchema,
  name: z.string().min(1, 'Name cannot be empty').max(100),
  role: z.enum(['admin', 'owner', 'manager', 'editor', 'viewer', 'guest']),
  tenantId: z.string().uuid().optional(),
  password: z.string().min(8).optional(),
});

export const UpdateUserSchema = z.object({
  email: EmailSchema.optional(),
  name: z.string().min(1, 'Name cannot be empty').max(100).optional(),
  role: z.enum(['admin', 'owner', 'manager', 'editor', 'viewer', 'guest']).optional(),
  permissions: z.array(z.string().min(1, 'Permission cannot be empty')).optional(),
  tenantId: z.string().uuid().optional(),
});

export const UserLoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Password cannot be empty'),
});

export const UserPasswordResetSchema = z.object({
  email: EmailSchema,
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

export type User = z.infer<typeof UserSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type UserLoginInput = z.infer<typeof UserLoginSchema>;
export type UserPasswordResetInput = z.infer<typeof UserPasswordResetSchema>;
