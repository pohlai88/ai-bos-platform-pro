import { z } from 'zod';

export const APISchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string().optional(),
  endpoints: z.array(
    z.object({
      path: z.string(),
      method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
      description: z.string().optional(),
      parameters: z
        .array(
          z.object({
            name: z.string(),
            type: z.string(),
            required: z.boolean(),
            description: z.string().optional(),
          })
        )
        .optional(),
    })
  ),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type API = z.infer<typeof APISchema>;
