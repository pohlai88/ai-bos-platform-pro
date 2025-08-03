#!/usr/bin/env node

import { spawn } from 'child_process';
import fs from 'fs';


console.log('🔍 AI-BOS Validation Script');
console.log('===========================\n');

interface ValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
}

async function runCommand(command: string, args: string[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log(`Running: ${command} ${args.join(' ')}`);

    const child = spawn(command, args, { stdio: 'inherit' });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });

    child.on('error', (error) => {
      reject(error);
    });
  });
}

function checkFileExists(filePath: string, description: string): boolean {
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${description}: ${filePath}`);
    return true;
  } else {
    console.log(`❌ ${description}: ${filePath} (missing)`);
    return false;
  }
}

function checkDirectoryExists(dirPath: string, description: string): boolean {
  if (fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()) {
    console.log(`✅ ${description}: ${dirPath}`);
    return true;
  } else {
    console.log(`❌ ${description}: ${dirPath} (missing)`);
    return false;
  }
}

async function validate(): Promise<ValidationResult> {
  const result: ValidationResult = {
    success: true,
    errors: [],
    warnings: []
  };

  try {
    console.log('📁 Checking directory structure...\n');

    // Check required directories
    const requiredDirs: [string, string][] = [
      ['apps', 'Apps directory'],
      ['apps/frontend', 'Frontend app directory'],
      ['apps/backend', 'Backend app directory'],
      ['apps/admin-dashboard', 'Admin dashboard app directory'],
      ['packages', 'Packages directory'],
      ['packages/shared-infrastructure', 'Shared infrastructure package'],
      ['packages/types', 'Types package'],
      ['packages/logger', 'Logger package'],
      ['packages/db-governor', 'DB Governor package'],
      ['manifests/db', 'Database manifests directory'],
      ['manifests', 'Manifests directory'],
      ['manifests/ui', 'UI manifests directory'],
      ['manifests/logic', 'Logic manifests directory'],
      ['manifests/logic/workflows', 'Workflow manifests directory'],
      ['manifests/logic/rules', 'Rules manifests directory'],
      ['manifests/ref', 'Reference manifests directory'],
      ['manifests/security', 'Security manifests directory'],

      ['scripts', 'Scripts directory'],
      ['test', 'Test directory'],
      ['test/e2e', 'E2E tests directory'],
      ['test/unit', 'Unit tests directory'],
      ['test/integration', 'Integration tests directory'],
      ['docs', 'Documentation directory'],
      ['docker', 'Docker directory'],
      ['k8s', 'Kubernetes directory'],
      ['ci', 'CI directory']
    ];

    requiredDirs.forEach(([dir, description]) => {
      if (!checkDirectoryExists(dir, description)) {
        result.success = false;
        result.errors.push(`Missing directory: ${dir}`);
      }
    });

    console.log('\n📄 Checking configuration files...\n');

    // Check required files
    const requiredFiles: [string, string][] = [
      ['package.json', 'Root package.json'],
      ['pnpm-workspace.yaml', 'pnpm workspace config'],
      ['turbo.json', 'Turborepo config'],
      ['tsconfig.base.json', 'Base TypeScript config'],
      ['eslint.config.js', 'ESLint config'],
      ['.prettierrc', 'Prettier config'],
      ['.editorconfig', 'Editor config'],
      ['.gitignore', 'Git ignore'],
      ['.nvmrc', 'Node version'],
      ['VERSION', 'Version file'],
      ['manifests/ui/app.manifest.json', 'App manifest'],
      ['manifests/ui/app.manifest.schema.json', 'Manifest schema'],
      ['test/setup.ts', 'Test setup'],
      ['test/vitest.config.ts', 'Vitest config'],
      ['scripts/dev.ts', 'Development CLI'],
      ['scripts/bootstrap.ts', 'Bootstrap script'],
      ['scripts/lint-manifest.ts', 'Manifest linter'],
      ['FINAL_DEVELOPMENT_PLAN.md', 'Development plan']
    ];

    requiredFiles.forEach(([file, description]) => {
      if (!checkFileExists(file, description)) {
        result.success = false;
        result.errors.push(`Missing file: ${file}`);
      }
    });

    console.log('\n🔧 Checking build system...\n');

    // Check build commands
    try {
      await runCommand('pnpm', ['type-check']);
      console.log('✅ TypeScript compilation: PASSED');
    } catch (error) {
      console.log('❌ TypeScript compilation: FAILED');
      result.success = false;
      result.errors.push('TypeScript compilation failed');
    }

    try {
      await runCommand('pnpm', ['lint']);
      console.log('✅ ESLint validation: PASSED');
    } catch (error) {
      console.log('❌ ESLint validation: FAILED');
      result.success = false;
      result.errors.push('ESLint validation failed');
    }

    console.log('\n📊 Validation Summary');
    console.log('====================');

    if (result.success) {
      console.log('✅ All checks passed!');
    } else {
      console.log('❌ Validation failed with errors:');
      result.errors.forEach(error => console.log(`  - ${error}`));
    }

    if (result.warnings.length > 0) {
      console.log('\n⚠️  Warnings:');
      result.warnings.forEach(warning => console.log(`  - ${warning}`));
    }

  } catch (error) {
    console.error('💥 Validation script failed:', error);
    result.success = false;
    result.errors.push(`Script error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return result;
}

// Run validation if called directly
if (require.main === module) {
  validate().then(result => {
    process.exit(result.success ? 0 : 1);
  }).catch(error => {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  });
}

export { validate };
export type { ValidationResult };
