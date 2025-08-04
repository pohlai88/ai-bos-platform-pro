import { z } from 'zod';

// CLI Options Schema
export const CLIOptionsSchema = z.object({
  verbose: z.boolean().default(false),
  quiet: z.boolean().default(false),
  config: z.string().optional(),
  output: z.string().optional(),
  format: z.enum(['json', 'text', 'table']).default('text'),
});

export type CLIOptions = z.infer<typeof CLIOptionsSchema>;

// Create Options Schema
export const CreateOptionsSchema = z.object({
  template: z.string(),
  name: z.string(),
  description: z.string().optional(),
  author: z.string().optional(),
  email: z.string().email().optional(),
  version: z.string().default('1.0.0'),
  apiVersion: z.string().default('2024.1.0'),
  permissions: z.array(z.string()).default([]),
  dependencies: z.record(z.string()).default({}),
});

export type CreateOptions = z.infer<typeof CreateOptionsSchema>;

// Lint Result Schema
export const LintResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(
    z.object({
      rule: z.string(),
      message: z.string(),
      line: z.number().optional(),
      column: z.number().optional(),
      severity: z.enum(['error', 'warning', 'info']),
    })
  ),
  warnings: z.array(
    z.object({
      rule: z.string(),
      message: z.string(),
      line: z.number().optional(),
      column: z.number().optional(),
    })
  ),
  summary: z.object({
    total: z.number(),
    errors: z.number(),
    warnings: z.number(),
    info: z.number(),
  }),
});

export type LintResult = z.infer<typeof LintResultSchema>;

// Test Result Schema
export const TestResultSchema = z.object({
  passed: z.number(),
  failed: z.number(),
  total: z.number(),
  duration: z.number(),
  coverage: z
    .object({
      statements: z.number(),
      branches: z.number(),
      functions: z.number(),
      lines: z.number(),
    })
    .optional(),
  results: z.array(
    z.object({
      name: z.string(),
      status: z.enum(['passed', 'failed', 'skipped']),
      duration: z.number(),
      error: z.string().optional(),
    })
  ),
});

export type TestResult = z.infer<typeof TestResultSchema>;

// Audit Result Schema
export const AuditResultSchema = z.object({
  score: z.number().min(0).max(100),
  issues: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      severity: z.enum(['low', 'medium', 'high', 'critical']),
      category: z.string(),
      recommendation: z.string(),
      cwe: z.string().optional(),
    })
  ),
  summary: z.object({
    total: z.number(),
    critical: z.number(),
    high: z.number(),
    medium: z.number(),
    low: z.number(),
  }),
  permissions: z.object({
    score: z.number().min(0).max(10),
    issues: z.array(z.string()),
  }),
  quotas: z.object({
    score: z.number().min(0).max(10),
    issues: z.array(z.string()),
  }),
  isolation: z.object({
    score: z.number().min(0).max(10),
    issues: z.array(z.string()),
  }),
});

export type AuditResult = z.infer<typeof AuditResultSchema>;

// Build Result Schema
export const BuildResultSchema = z.object({
  success: z.boolean(),
  output: z.string(),
  size: z.number(),
  duration: z.number(),
  warnings: z.array(z.string()),
  errors: z.array(z.string()),
});

export type BuildResult = z.infer<typeof BuildResultSchema>;

// Publish Result Schema
export const PublishResultSchema = z.object({
  success: z.boolean(),
  appId: z.string().optional(),
  version: z.string().optional(),
  url: z.string().optional(),
  message: z.string(),
});

export type PublishResult = z.infer<typeof PublishResultSchema>;
