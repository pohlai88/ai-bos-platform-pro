import { z } from 'zod';

// State Data Schema
export const StateDataSchema = z.object({
  value: z.unknown(),
  metadata: z.object({
    version: z.number(),
    timestamp: z.date(),
    appId: z.string(),
    userId: z.string().optional(),
  }),
});

export type StateData = z.infer<typeof StateDataSchema>;

// Store Schema
export const StoreSchema = z.object({
  appId: z.string(),
  initialState: z.unknown(),
  currentState: z.unknown(),
  subscribers: z.array(z.string()),
  isPersisted: z.boolean(),
});

export type Store = z.infer<typeof StoreSchema>;

// State Event Schema
export const StateEventSchema = z.object({
  type: z.enum(['state_changed', 'state_shared', 'state_persisted', 'state_restored']),
  appId: z.string(),
  key: z.string(),
  data: StateDataSchema,
  timestamp: z.date(),
});

export type StateEvent = z.infer<typeof StateEventSchema>;

// Shared State Schema
export const SharedStateSchema = z.object({
  key: z.string(),
  data: StateDataSchema,
  permissions: z.array(z.string()),
  expiresAt: z.date().optional(),
  isPublic: z.boolean(),
});

export type SharedState = z.infer<typeof SharedStateSchema>;

// State Bus Configuration Schema
export const StateBusConfigSchema = z.object({
  redisUrl: z.string().url(),
  maxStateSize: z.number().positive(),
  defaultTtl: z.number().positive(),
  enablePersistence: z.boolean(),
  enableSharing: z.boolean(),
});

export type StateBusConfig = z.infer<typeof StateBusConfigSchema>;

// State Subscription Schema
export const StateSubscriptionSchema = z.object({
  appId: z.string(),
  key: z.string(),
  callback: z.any(), // We'll type this manually
  filter: z.any().optional(), // We'll type this manually
});

export type StateSubscription = {
  appId: string;
  key: string;
  callback: (event: StateEvent) => void;
  filter?: (event: StateEvent) => boolean;
};
