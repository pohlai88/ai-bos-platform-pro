#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';

// Simple logging functions
function log(message: string, color: string = 'white'): void {
  const colors = {
    red: '\x1b[31m',
    green: '\x1b[32m',
    blue: '\x1b[34m',
    white: '\x1b[37m',
  };
  console.log(`${colors[color as keyof typeof colors] || colors.white}${message}\x1b[0m`);
}

function logSection(title: string): void {
  log(`\n=== ${title} ===`, 'blue');
}

/**
 * Generate comprehensive middleware manifest
 */
function generateMiddlewareManifest(): {
  generatedAt: string;
  version: string;
  middleware: {
    cors: {
      exports: string[];
      async: boolean;
      inputType: string;
      outputType: string;
      tags: string[];
      description: string;
    };
    rateLimit: {
      exports: string[];
      async: boolean;
      inputType: string;
      outputType: string;
      tags: string[];
      description: string;
    };
    auth: {
      exports: string[];
      async: boolean;
      inputType: string;
      outputType: string;
      tags: string[];
      description: string;
    };
    errorHandler: {
      exports: string[];
      async: boolean;
      inputType: string;
      outputType: string;
      tags: string[];
      description: string;
    };
  };
  composition: { order: string[]; rules: string[] };
  validation: {
    requiredTags: { secure: string[]; 'rate-limiting': string[]; 'error-handling': string[] };
    forbiddenCombinations: string[][];
  };
} {
  logSection('GENERATING MIDDLEWARE MANIFEST');

  const manifest = {
    generatedAt: new Date().toISOString(),
    version: '1.0.0',
    middleware: {
      cors: {
        exports: ['cors'],
        async: false,
        inputType: 'NextRequest',
        outputType: 'NextRequest',
        tags: ['security', 'cors'],
        description: 'CORS middleware for cross-origin requests',
      },
      rateLimit: {
        exports: ['rateLimit', 'aiRateLimit'],
        async: true,
        inputType: 'NextRequest',
        outputType: 'NextRequest',
        tags: ['security', 'rate-limiting'],
        description: 'Rate limiting middleware for API protection',
      },
      auth: {
        exports: ['requireAuth', 'AuthenticatedRequest'],
        async: true,
        inputType: 'NextRequest',
        outputType: 'AuthenticatedRequest',
        tags: ['security', 'authentication'],
        description: 'Authentication middleware for protected routes',
      },
      errorHandler: {
        exports: ['errorHandler', 'HttpError'],
        async: false,
        inputType: 'Error',
        outputType: 'NextResponse',
        tags: ['error-handling'],
        description: 'Error handling middleware for consistent error responses',
      },
    },
    composition: {
      order: ['cors', 'rateLimit', 'auth', 'errorHandler'],
      rules: [
        'CORS must be first in the chain',
        'Rate limiting should come before authentication',
        'Authentication is required for protected routes',
        'Error handling should be last',
      ],
    },
    validation: {
      requiredTags: {
        secure: ['security'],
        'rate-limiting': ['rate-limiting'],
        'error-handling': ['error-handling'],
      },
      forbiddenCombinations: [
        ['cors', 'errorHandler'], // CORS and error handler shouldn't be used together directly
      ],
    },
  };

  // Create .aibos directory if it doesn't exist
  const aibosDir = path.join(process.cwd(), '.aibos');
  if (!fs.existsSync(aibosDir)) {
    fs.mkdirSync(aibosDir, { recursive: true });
    log('Created .aibos directory', 'green');
  }

  // Write manifest file
  const manifestPath = path.join(aibosDir, 'middleware-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  log(`✅ Middleware manifest generated: ${manifestPath}`, 'green');

  // Generate TypeScript types
  generateTypeScriptTypes(manifest);

  return manifest;
}

/**
 * Generate TypeScript types for middleware
 */
function generateTypeScriptTypes(manifest: any): void {
  logSection('GENERATING TYPESCRIPT TYPES');

  const typesContent = `/**
 * 🔧 MIDDLEWARE TYPES
 *
 * Auto-generated types for middleware system
 * Generated from middleware manifest
 */

import { NextRequestFromServer, NextRequestFromAuth } from '../types/prevention/branded-types';
import { logger } from '@ai-bos/logger';


// Middleware function type
export type MiddlewareFunction<I extends Request = Request, O extends Request = Request> =
  (req: I) => Promise<O>;

// Middleware metadata
export interface MiddlewareMetadata {
  tags?: string[];
  async?: boolean;
  inputType?: string;
  outputType?: string;
  description?: string;
}

// Available middleware names
export type MiddlewareName = ${Object.keys(manifest.middleware)
    .map((name: string) => `'${name}'`)
    .join(' | ')};

// Middleware composition order
export type MiddlewareOrder = ${manifest.composition.order.map((name: string) => `'${name}'`).join(' | ')};

// Required tags for secure routes
export type RequiredTags = ${Object.keys(manifest.validation.requiredTags)
    .map((tag: string) => `'${tag}'`)
    .join(' | ')};

// Middleware manifest type
export interface MiddlewareManifest {
  generatedAt: string;
  version: string;
  middleware: Record<string, {
    exports: string[];
    async: boolean;
    inputType: string;
    outputType: string;
    tags: string[];
    description: string;
  }>;
  composition: {
    order: string[];
    rules: string[];
  };
  validation: {
    requiredTags: Record<string, string[]>;
    forbiddenCombinations: string[][];
  };
}
`;

  const typesPath = path.join(process.cwd(), 'types', 'middleware.ts');

  // Create types directory if it doesn't exist
  const typesDir = path.dirname(typesPath);
  if (!fs.existsSync(typesDir)) {
    fs.mkdirSync(typesDir, { recursive: true });
  }

  fs.writeFileSync(typesPath, typesContent);
  log(`✅ TypeScript types generated: ${typesPath}`, 'green');
}

/**
 * Validate middleware manifest
 */
function validateManifest(manifest: any): void {
  logSection('VALIDATING MIDDLEWARE MANIFEST');

  const errors: string[] = [];

  // Check for required fields
  for (const [name, middleware] of Object.entries(manifest.middleware)) {
    if (!middleware.exports || !Array.isArray(middleware.exports)) {
      errors.push(`Middleware "${name}" missing exports array`);
    }

    if (typeof middleware.async !== 'boolean') {
      errors.push(`Middleware "${name}" missing async flag`);
    }

    if (!middleware.inputType || !middleware.outputType) {
      errors.push(`Middleware "${name}" missing input/output types`);
    }

    if (!middleware.tags || !Array.isArray(middleware.tags)) {
      errors.push(`Middleware "${name}" missing tags array`);
    }
  }

  // Validate composition order
  const order = manifest.composition.order;
  const middlewareNames = Object.keys(manifest.middleware);

  for (const name of order) {
    if (!middlewareNames.includes(name)) {
      errors.push(`Composition order references unknown middleware: ${name}`);
    }
  }

  if (errors.length > 0) {
    log('❌ Validation errors found:', 'red');
    errors.forEach((error) => log(`  - ${error}`, 'red'));
    throw new Error('Middleware manifest validation failed');
  }

  log('✅ Middleware manifest validation passed', 'green');
}

/**
 * Main execution function
 */
function main(): void {
  try {
    logSection('MIDDLEWARE MANIFEST GENERATOR');
    log('Generating comprehensive middleware manifest...', 'blue');

    const manifest = generateMiddlewareManifest();
    validateManifest(manifest);

    logSection('GENERATION COMPLETE');
    log('✅ Middleware manifest and types generated successfully', 'green');
    log('📋 Manifest includes:', 'blue');
    log('  - Middleware definitions with metadata', 'blue');
    log('  - Composition order and rules', 'blue');
    log('  - Validation requirements', 'blue');
    log('  - TypeScript type definitions', 'blue');
  } catch (error) {
    log(
      `❌ Error generating middleware manifest: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'red'
    );
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}
