import { z } from 'zod';

// App Manifest Schema
export const AppManifestSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  apiVersion: z.string(),
  minPlatformVersion: z.string(),
  author: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string().email(),
  }),
  permissions: z.array(z.string()),
  dependencies: z.record(z.string()).optional(),
  experimental: z.boolean().default(false),
  previewMode: z.boolean().default(false),
});

export type AppManifest = z.infer<typeof AppManifestSchema>;

// Validation Result Schema
export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  compatibility: z.object({
    apiVersion: z.boolean(),
    platformVersion: z.boolean(),
    dependencies: z.boolean(),
    permissions: z.boolean(),
  }),
  migrationPath: z.array(z.string()).optional(),
});

export type ValidationResult = z.infer<typeof ValidationResultSchema>;

// Platform Version Schema
export const PlatformVersionSchema = z.object({
  version: z.string(),
  apiVersions: z.array(z.string()),
  deprecatedFeatures: z.array(z.string()).default([]),
  breakingChanges: z.array(z.string()).default([]),
  migrationGuides: z.record(z.string()).default({}),
});

export type PlatformVersion = z.infer<typeof PlatformVersionSchema>;

// Dependency Schema
export const DependencySchema = z.object({
  name: z.string(),
  version: z.string(),
  required: z.boolean().default(true),
  type: z.enum(['runtime', 'build', 'peer']).default('runtime'),
});

export type Dependency = z.infer<typeof DependencySchema>;

// Migration Path Schema
export const MigrationPathSchema = z.object({
  fromVersion: z.string(),
  toVersion: z.string(),
  steps: z.array(
    z.object({
      step: z.number(),
      description: z.string(),
      action: z.string(),
      required: z.boolean(),
    })
  ),
  estimatedTime: z.string(),
  risk: z.enum(['low', 'medium', 'high']),
});

export type MigrationPath = z.infer<typeof MigrationPathSchema>;

// Version Checker Configuration Schema
export const VersionCheckerConfigSchema = z.object({
  platformVersion: z.string(),
  supportedApiVersions: z.array(z.string()),
  deprecatedVersions: z.array(z.string()).default([]),
  migrationEnabled: z.boolean().default(true),
  autoMigration: z.boolean().default(false),
  strictMode: z.boolean().default(false),
});

export type VersionCheckerConfig = z.infer<typeof VersionCheckerConfigSchema>;
