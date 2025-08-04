import { z } from 'zod';

export const TelemetrySchema = z.object({
  eventId: z.string(),
  eventType: z.string(),
  userId: z.string().optional(),
  tenantId: z.string().optional(),
  timestamp: z.string().datetime({ offset: true }),
  metadata: z.record(z.string(), z.unknown()).optional(),
  sessionId: z.string().optional(),
  requestId: z.string().optional(),
  performance: z
    .object({
      duration: z.number().optional(),
      memoryUsage: z.number().optional(),
      cpuUsage: z.number().optional(),
    })
    .optional(),
});

export type Telemetry = z.infer<typeof TelemetrySchema>;
