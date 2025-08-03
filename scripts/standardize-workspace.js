#!/usr/bin/env node

/**
 * 🎯 WORKSPACE STANDARDIZATION SCRIPT
 * Ensures all packages have consistent configurations
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 📁 PACKAGE TEMPLATES
const packageTemplate = {
  scripts: {
    build: 'tsc',
    dev: 'tsc --watch',
    typeCheck: 'tsc --noEmit',
    lint: 'eslint src --ext .ts,.tsx',
    test: 'vitest',
    clean: 'rm -rf dist'
  },
  devDependencies: {
    typescript: '^5.8.3',
    vitest: '^3.2.4'
  }
};

const tsconfigTemplate = {
  extends: '../../tsconfig.workspace.json',
  compilerOptions: {
    outDir: './dist',
    rootDir: './src'
  },
  include: ['src/**/*'],
  exclude: ['node_modules', 'dist', '**/*.test.ts', '**/*.spec.ts']
};

// 🎯 STANDARDIZE PACKAGES
function standardizePackages() {
  console.log('🎯 Standardizing workspace packages...');
  
  const packages = [
    'packages/auth-agent',
    'packages/ai-governor', 
    'packages/manifestor-core',
    'packages/aibos-hooks',
    'packages/types',
    'packages/logger',
    'packages/shared-infrastructure',
    'packages/db-governor'
  ];
  
  packages.forEach(pkgPath => {
    const fullPath = path.join(rootDir, pkgPath);
    if (fs.existsSync(fullPath)) {
      standardizePackage(fullPath, pkgPath);
    }
  });
}

// 🎯 STANDARDIZE APPS
function standardizeApps() {
  console.log('🎯 Standardizing workspace apps...');
  
  const apps = [
    'apps/frontend',
    'apps/backend',
    'apps/admin-dashboard'
  ];
  
  apps.forEach(appPath => {
    const fullPath = path.join(rootDir, appPath);
    if (fs.existsSync(fullPath)) {
      standardizeApp(fullPath, appPath);
    }
  });
}

// 🔧 STANDARDIZE INDIVIDUAL PACKAGE
function standardizePackage(pkgPath, pkgName) {
  console.log(`  📦 Standardizing ${pkgName}...`);
  
  // Update package.json
  const packageJsonPath = path.join(pkgPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    // Standardize scripts
    pkg.scripts = {
      ...packageTemplate.scripts,
      ...pkg.scripts // Keep existing custom scripts
    };
    
    // Standardize devDependencies
    pkg.devDependencies = {
      ...packageTemplate.devDependencies,
      ...pkg.devDependencies // Keep existing deps
    };
    
    fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');
  }
  
  // Create/update tsconfig.json
  const tsconfigPath = path.join(pkgPath, 'tsconfig.json');
  fs.writeFileSync(tsconfigPath, JSON.stringify(tsconfigTemplate, null, 2) + '\n');
  
  // Remove individual ESLint configs (use workspace config)
  const eslintPath = path.join(pkgPath, '.eslintrc.js');
  if (fs.existsSync(eslintPath)) {
    fs.unlinkSync(eslintPath);
  }
}

// 🔧 STANDARDIZE INDIVIDUAL APP
function standardizeApp(appPath, appName) {
  console.log(`  📱 Standardizing ${appName}...`);
  
  // Update package.json
  const packageJsonPath = path.join(appPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    // Standardize scripts
    pkg.scripts = {
      ...packageTemplate.scripts,
      ...pkg.scripts // Keep existing custom scripts
    };
    
    // Standardize devDependencies
    pkg.devDependencies = {
      ...packageTemplate.devDependencies,
      ...pkg.devDependencies // Keep existing deps
    };
    
    fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');
  }
  
  // Create/update tsconfig.json
  const tsconfigPath = path.join(appPath, 'tsconfig.json');
  const appTsconfig = {
    ...tsconfigTemplate,
    extends: '../tsconfig.workspace.json'
  };
  fs.writeFileSync(tsconfigPath, JSON.stringify(appTsconfig, null, 2) + '\n');
  
  // Remove individual ESLint configs (use workspace config)
  const eslintPath = path.join(appPath, '.eslintrc.js');
  if (fs.existsSync(eslintPath)) {
    fs.unlinkSync(eslintPath);
  }
}

// 🚀 MAIN EXECUTION
function main() {
  console.log('🎯 AI-BOS Workspace Standardization');
  console.log('=====================================\n');
  
  try {
    standardizePackages();
    standardizeApps();
    
    console.log('\n✅ Workspace standardization complete!');
    console.log('\n📋 What was standardized:');
    console.log('  • All package.json scripts');
    console.log('  • All tsconfig.json files');
    console.log('  • Removed individual ESLint configs');
    console.log('  • Consistent devDependencies');
    
  } catch (error) {
    console.error('❌ Standardization failed:', error);
    process.exit(1);
  }
}

main(); 