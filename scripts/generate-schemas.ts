#!/usr/bin/env tsx

import { z } from 'zod';
import fs from 'fs';
import path from 'path';
// Logger removed - using console instead

// Common schemas for the AI-BOS platform
const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(['admin', 'user', 'guest']),
  tenantId: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const ManifestSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  version: z.string(),
  type: z.enum(['dashboard', 'form', 'list', 'detail']),
  layout: z.record(z.string(), z.unknown()),
  components: z.array(z.record(z.string(), z.unknown())),
  permissions: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

const APISchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
  path: z.string(),
  handler: z.string(),
  middleware: z.array(z.string()).optional(),
  validation: z.record(z.string(), z.unknown()).optional(),
});

const ErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.date(),
});

const TelemetrySchema = z.object({
  event: z.string(),
  data: z.record(z.string(), z.unknown()),
  timestamp: z.date(),
  userId: z.string().optional(),
  sessionId: z.string().optional(),
});

// Generate TypeScript types from schemas
const schemas = {
  User: UserSchema,
  Manifest: ManifestSchema,
  API: APISchema,
  Error: ErrorSchema,
  Telemetry: TelemetrySchema,
};

const schemasDir = path.join(process.cwd(), 'packages', 'shared-infrastructure', 'src', 'schemas');

// Ensure schemas directory exists
if (!fs.existsSync(schemasDir)) {
  fs.mkdirSync(schemasDir, { recursive: true });
}

// Generate schema files
Object.entries(schemas).forEach(([name, schema]) => {
  const schemaContent = `import { z } from 'zod';

export const ${name}Schema = ${schema.toString()};

export type ${name} = z.infer<typeof ${name}Schema>;
`;

  const filePath = path.join(schemasDir, `${name.toLowerCase()}.ts`);
  fs.writeFileSync(filePath, schemaContent);
  console.log(`✅ Generated schema: ${filePath}`);
});

// Generate index file
const indexContent = `// Auto-generated schema exports
export * from './user';
export * from './manifest';
export * from './api';
export * from './error';
export * from './telemetry';
`;

fs.writeFileSync(path.join(schemasDir, 'index.ts'), indexContent);
console.log('✅ Generated schema index file');

console.log('\n🎉 Schema generation complete!');
console.log('Next steps:');
console.log('1. Import schemas in your API routes');
console.log('2. Replace any types with proper validation');
console.log('3. Use schema.parse() for runtime validation');
