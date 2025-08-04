import { z } from 'zod';

export const ManifestSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string().optional(),
  author: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string().email().optional(),
  }),
  tenantId: z.string(),
  components: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['ui', 'api', 'database', 'workflow']),
      name: z.string(),
      version: z.string(),
      configuration: z.record(z.string(), z.unknown()).optional(),
    })
  ),
  permissions: z
    .array(
      z.object({
        resource: z.string(),
        action: z.string(),
        scope: z.enum(['read', 'write', 'admin']).optional(),
      })
    )
    .optional(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type Manifest = z.infer<typeof ManifestSchema>;
