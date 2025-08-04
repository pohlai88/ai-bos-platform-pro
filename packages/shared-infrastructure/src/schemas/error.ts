import { z } from 'zod';

export const ErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.string().optional(),
  timestamp: z.string().datetime({ offset: true }),
  requestId: z.string().optional(),
  userId: z.string().optional(),
  tenantId: z.string().optional(),
});

export type Error = z.infer<typeof ErrorSchema>;
