import { pgTable, uuid, varchar, timestamp, boolean, jsonb, index } from 'drizzle-orm/pg-core';
import { z } from 'zod';

// User table definition
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 255 }).notNull(),
    role: varchar('role', { length: 50 }).notNull().default('user'),
    tenantId: uuid('tenant_id').references(() => tenants.id),
    isActive: boolean('is_active').default(true),
    settings: jsonb('settings').default({}),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    emailIdx: index('users_email_idx').on(table.email),
    tenantIdx: index('users_tenant_idx').on(table.tenantId),
    activeIdx: index('users_active_idx').on(table.isActive),
  })
);

// User insert schema
export const insertUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(255),
  role: z.enum(['admin', 'user', 'guest']).default('user'),
  tenantId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
  settings: z.record(z.string(), z.unknown()).default({}),
});

// User select schema
export const selectUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  name: z.string(),
  role: z.string(),
  tenantId: z.string().uuid().nullable(),
  isActive: z.boolean(),
  settings: z.record(z.string(), z.unknown()),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// User update schema
export const updateUserSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().min(1).max(255).optional(),
  role: z.enum(['admin', 'user', 'guest']).optional(),
  tenantId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export type User = z.infer<typeof selectUserSchema>;
export type NewUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;

// Import tenants for the foreign key reference
import { tenants } from './tenants';
