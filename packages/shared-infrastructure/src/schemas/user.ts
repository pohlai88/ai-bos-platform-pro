import { z } from 'zod';

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  tenantId: z.string(),
  role: z.enum(['admin', 'user', 'viewer']),
  permissions: z.array(z.string()).optional(),
  isActive: z.boolean(),
  lastLoginAt: z.string().datetime({ offset: true }).optional(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type User = z.infer<typeof UserSchema>;
