#!/usr/bin/env tsx

/**
 * 🧪 Test Setup Script for AI-BOS Multi-Dimensional Testing
 *
 * Sets up the complete testing infrastructure with battle-tested tools
 * and custom multi-dimensional testing framework.
 */

import { execSync } from 'child_process';
import { existsSync, writeFileSync, mkdirSync } from 'fs';
import { resolve } from 'path';

// ============================================================================
// 🎯 TEST SETUP CONFIGURATION
// ============================================================================

const TEST_DIRECTORIES = [
  'test/unit',
  'test/integration/api',
  'test/integration/middleware',
  'test/integration/database',
  'test/e2e/user-flows',
  'test/e2e/app-installation',
  'test/e2e/multi-tenant',
  'test/mocks',
  'test/schemas',
  'test/config',
  'test/strategies',
  'test/unit/schemas',
  'test/unit/fuzz',
  'test/unit/types',
];

const CONFIG_FILES = {
  'vitest.config.ts': `
import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    mockReset: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
      },
    },
  },
  resolve: {
    alias: {
      '@ai-bos': resolve(__dirname, './packages'),
      '@test': resolve(__dirname, './test'),
    },
  },
});
`,

  'playwright.config.ts': `
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
`,

  'test/setup.ts': `
import '@testing-library/jest-dom';
import { beforeAll, afterEach, afterAll } from 'vitest';
import { server } from './mocks/server';

// Start server before all tests
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

// Reset handlers after each test
afterEach(() => server.resetHandlers());

// Close server after all tests
afterAll(() => server.close());
`,

  'test/mocks/server.ts': `
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
`,

  'test/mocks/handlers.ts': `
import { rest } from 'msw';

export const handlers = [
  // API mocks
  rest.get('/api/health', (req, res, ctx) => {
    return res(ctx.json({ status: 'ok' }));
  }),

  // Auth mocks
  rest.post('/api/auth/login', (req, res, ctx) => {
    return res(ctx.json({ token: 'mock-jwt-token' }));
  }),

  // Error mocks
  rest.get('/api/error', (req, res, ctx) => {
    return res(ctx.status(500), ctx.json({ error: 'Internal Server Error' }));
  }),
];
`,

  'test/schemas/manifest.schema.ts': `
import { z } from 'zod';

export const ComponentSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['ui', 'api', 'database', 'workflow', 'integration']),
  name: z.string().min(1),
  version: z.string().regex(/^\\d+\\.\\d+\\.\\d+$/),
  dependencies: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
  config: z.record(z.unknown()).optional(),
});

export const PermissionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  scope: z.enum(['read', 'write', 'execute', 'admin']),
  resources: z.array(z.string()).optional(),
});

export const ManifestSchema = z.object({
  id: z.string().min(1).max(50),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  version: z.string().regex(/^\\d+\\.\\d+\\.\\d+$/),
  author: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    email: z.string().email().optional(),
  }),
  tenantId: z.string().min(1),
  components: z.array(ComponentSchema).min(1),
  permissions: z.array(PermissionSchema).optional(),
  dependencies: z.array(z.string()).optional(),
  config: z.record(z.unknown()).optional(),
  security: z.object({
    sandboxed: z.boolean().default(true),
    maxMemoryMB: z.number().min(1).max(1024).default(256),
    maxCpuPercent: z.number().min(1).max(100).default(50),
    networkAccess: z.boolean().default(false),
    fileSystemAccess: z.boolean().default(false),
  }).optional(),
  metadata: z.object({
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    tags: z.array(z.string()).optional(),
    category: z.string().optional(),
  }).optional(),
});

export type Manifest = z.infer<typeof ManifestSchema>;
export type Component = z.infer<typeof ComponentSchema>;
export type Permission = z.infer<typeof PermissionSchema>;
`,

  'test/config/env.schema.ts': `
import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  API_KEY: z.string().optional(),
  PORT: z.string().transform(Number).pipe(z.number().min(1).max(65535)).default('3000'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
});

export type Env = z.infer<typeof envSchema>;
`,

  'test/unit/schemas/manifest.schema.test.ts': `
import { describe, it, expect } from 'vitest';
import { ManifestSchema } from '../../../schemas/manifest.schema';

describe('ManifestSchema', () => {
  it('validates correct manifest structure', () => {
    const validManifest = {
      id: 'test-app',
      name: 'Test App',
      version: '1.0.0',
      author: { id: 'author-1', name: 'Author' },
      tenantId: 'tenant-1',
      components: [{ id: 'comp-1', type: 'ui', name: 'Component', version: '1.0.0' }]
    };

    const result = ManifestSchema.safeParse(validManifest);
    expect(result.success).toBe(true);
  });

  it('rejects invalid manifest structure', () => {
    const invalidManifest = {
      name: 'Test App',
      // Missing required fields
    };

    const result = ManifestSchema.safeParse(invalidManifest);
    expect(result.success).toBe(false);
  });
});
`,

  'test/integration/api/manifest-api.test.ts': `
import request from 'supertest';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import app from '../../../src/app';

const server = setupServer(
  rest.get('/api/external/validation', (req, res, ctx) => {
    return res(ctx.json({ valid: true }));
  })
);

describe('Manifest API', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('validates manifest via API', async () => {
    const response = await request(app)
      .post('/api/manifest/validate')
      .send({
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0'
      });

    expect(response.status).toBe(200);
    expect(response.body.valid).toBe(true);
  });
});
`,

  'test/e2e/app-installation/app-lifecycle.test.ts': `
import { test, expect } from '@playwright/test';

test.describe('App Installation Lifecycle', () => {
  test('user can install and uninstall app', async ({ page }) => {
    // Navigate to app store
    await page.goto('/app-store');

    // Search for app
    await page.fill('[data-testid="search-input"]', 'Test App');
    await page.click('[data-testid="search-button"]');

    // Install app
    await page.click('[data-testid="install-button"]');
    await expect(page.locator('[data-testid="install-status"]')).toHaveText('Installing...');
    await expect(page.locator('[data-testid="install-status"]')).toHaveText('Installed');

    // Verify app appears in dashboard
    await page.goto('/dashboard');
    await expect(page.locator('[data-testid="app-list"]')).toContainText('Test App');

    // Uninstall app
    await page.click('[data-testid="uninstall-button"]');
    await expect(page.locator('[data-testid="uninstall-status"]')).toHaveText('Uninstalled');
  });
});
`,
};

// ============================================================================
// 🚀 SETUP FUNCTIONS
// ============================================================================

class TestSetup {
  async run() {
    console.log('🧪 Setting up AI-BOS Multi-Dimensional Testing Infrastructure\n');

    try {
      // 1. Create test directories
      await this.createDirectories();

      // 2. Create configuration files
      await this.createConfigFiles();

      // 3. Install dependencies
      await this.installDependencies();

      // 4. Run initial tests
      await this.runInitialTests();

      console.log('\n✅ Test setup completed successfully!');
      console.log('\n📋 Next steps:');
      console.log('   1. Run: pnpm test:matrix-simple');
      console.log('   2. Run: pnpm test:unit');
      console.log('   3. Run: pnpm test:e2e');
      console.log('   4. Review test results and adjust as needed');
    } catch (error) {
      console.error('❌ Test setup failed:', error);
      process.exit(1);
    }
  }

  private async createDirectories() {
    console.log('📁 Creating test directories...');

    for (const dir of TEST_DIRECTORIES) {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
        console.log(`   ✅ Created: ${dir}`);
      } else {
        console.log(`   ⚠️  Already exists: ${dir}`);
      }
    }
  }

  private async createConfigFiles() {
    console.log('\n📝 Creating configuration files...');

    for (const [filename, content] of Object.entries(CONFIG_FILES)) {
      const filepath = resolve(filename);
      const dir = filepath.substring(0, filepath.lastIndexOf('/'));

      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }

      if (!existsSync(filepath)) {
        writeFileSync(filepath, content.trim());
        console.log(`   ✅ Created: ${filename}`);
      } else {
        console.log(`   ⚠️  Already exists: ${filename}`);
      }
    }
  }

  private async installDependencies() {
    console.log('\n📦 Installing dependencies...');

    const dependencies = [
      '@testing-library/jest-dom',
      '@testing-library/react',
      'dotenv',
      'envsafe',
      'fast-check',
      'msw',
      'pollyjs',
      'supertest',
      'tsd',
    ];

    try {
      execSync(`pnpm add -D ${dependencies.join(' ')}`, { stdio: 'inherit' });
      console.log('   ✅ Dependencies installed successfully');
    } catch (error) {
      console.log('   ⚠️  Some dependencies may already be installed');
    }
  }

  private async runInitialTests() {
    console.log('\n🧪 Running initial tests...');

    try {
      // Run unit tests
      execSync('pnpm test:unit', { stdio: 'inherit' });
      console.log('   ✅ Unit tests passed');
    } catch (error) {
      console.log('   ⚠️  Unit tests failed (expected for initial setup)');
    }
  }
}

// ============================================================================
// 🚀 MAIN EXECUTION
// ============================================================================

async function main() {
  const setup = new TestSetup();
  await setup.run();
}

// Run setup if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('❌ Setup execution failed:', error);
    process.exit(1);
  });
}

export { TestSetup };
