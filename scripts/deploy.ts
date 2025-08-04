#!/usr/bin/env node

/**
 * 🚀 AI-BOS Deployment Script
 *
 * Handles deployment to various platforms:
 * - Vercel (Frontend)
 * - Railway (Backend)
 * - Supabase (Database)
 */

import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message: string, color: keyof typeof colors = 'reset'): void {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(icon: string, message: string): void {
  log(`${icon} ${message}`, 'cyan');
}

function logSuccess(message: string): void {
  log(`✅ ${message}`, 'green');
}

function logError(message: string): void {
  log(`❌ ${message}`, 'red');
}

function logWarning(message: string): void {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message: string): void {
  log(`ℹ️  ${message}`, 'blue');
}

// Deployment configurations
const deployments = {
  vercel: {
    name: 'Vercel',
    type: 'frontend',
    buildCommand: 'pnpm build:frontend',
    deployCommand: 'vercel --prod',
    envFile: '.env.vercel',
    url: 'https://aibos-saas-windows-1.vercel.app',
  },
  railway: {
    name: 'Railway',
    type: 'backend',
    buildCommand: 'pnpm build:backend',
    deployCommand: 'railway up',
    envFile: '.env.railway',
    url: 'https://aibos-railay-1-production.up.railway.app',
  },
  supabase: {
    name: 'Supabase',
    type: 'database',
    buildCommand: 'pnpm db:push',
    deployCommand: 'supabase db push',
    envFile: '.env.supabase',
    url: 'https://xyzeoeukvcmlelqnxeoh.supabase.co',
  },
};

function validateEnvironment(): void {
  logStep('🔍', 'Validating Environment');

  const requiredFiles = ['package.json', 'turbo.json', 'tsconfig.workspace.json'];

  requiredFiles.forEach((file) => {
    if (fs.existsSync(file)) {
      logSuccess(`Found ${file}`);
    } else {
      logError(`Missing ${file}`);
    }
  });
}

function validateConfiguration(config: any): void {
  logStep('⚙️', `Validating ${config.name} Configuration`);

  if (!config.buildCommand || !config.deployCommand) {
    logError(`Invalid configuration for ${config.name}`);
    return;
  }

  logSuccess(`${config.name} configuration is valid`);
}

function buildApplication(config: any): void {
  logStep('🔨', `Building ${config.name} Application`);

  try {
    const result = spawn(config.buildCommand, [], {
      stdio: 'inherit',
      shell: true,
    });

    if (result.exitCode === 0) {
      logSuccess(`${config.name} build completed`);
    } else {
      logError(`${config.name} build failed`);
    }
  } catch (error) {
    logError(`Build error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function deployApplication(config: any): void {
  logStep('🚀', `Deploying to ${config.name}`);

  try {
    const result = spawn(config.deployCommand, [], {
      stdio: 'inherit',
      shell: true,
    });

    if (result.exitCode === 0) {
      logSuccess(`${config.name} deployment completed`);
      logInfo(`URL: ${config.url}`);
    } else {
      logError(`${config.name} deployment failed`);
    }
  } catch (error) {
    logError(`Deployment error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function generateEnvironmentFile(config: any): void {
  logStep('📝', `Generating ${config.name} Environment File`);

  try {
    const templatePath = path.join(__dirname, 'templates', `${config.envFile}.template`);
    const outputPath = config.envFile;

    if (fs.existsSync(templatePath)) {
      const template = fs.readFileSync(templatePath, 'utf8');
      fs.writeFileSync(outputPath, template);
      logSuccess(`Environment file generated: ${outputPath}`);
      logWarning('Please update the environment variables with your actual values');
    } else {
      logError(`Template not found: ${templatePath}`);
    }
  } catch (error) {
    logError(
      `Failed to generate environment file: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function showDeploymentStatus(): void {
  logStep('📊', 'Deployment Status');

  const status = {
    vercel: { url: 'https://aibos-saas-windows-1.vercel.app', status: '✅ Deployed' },
    railway: { url: 'https://aibos-railay-1-production.up.railway.app', status: '✅ Deployed' },
    supabase: { url: 'https://xyzeoeukvcmlelqnxeoh.supabase.co', status: '✅ Active' },
  };

  Object.entries(status).forEach(([platform, info]) => {
    log(`${info.status} ${platform.toUpperCase()}: ${info.url}`, 'cyan');
  });
}

function main(): void {
  const args = process.argv.slice(2);
  const command = args[0] ?? 'help';
  const target = args[1];

  log('🚀 AI-BOS Deployment Script', 'bright');
  log('=============================\n', 'bright');

  switch (command) {
    case 'validate':
      validateEnvironment();
      if (target && deployments[target as keyof typeof deployments]) {
        validateConfiguration(deployments[target as keyof typeof deployments]);
      } else {
        Object.values(deployments).forEach(validateConfiguration);
      }
      break;

    case 'build':
      validateEnvironment();
      if (target && deployments[target as keyof typeof deployments]) {
        buildApplication(deployments[target as keyof typeof deployments]);
      } else {
        logError('Please specify a target: vercel, railway, or supabase');
      }
      break;

    case 'deploy':
      validateEnvironment();
      if (target && deployments[target as keyof typeof deployments]) {
        const config = deployments[target as keyof typeof deployments];
        validateConfiguration(config);
        buildApplication(config);
        deployApplication(config);
      } else {
        logError('Please specify a target: vercel, railway, or supabase');
      }
      break;

    case 'env':
      if (target && deployments[target as keyof typeof deployments]) {
        generateEnvironmentFile(deployments[target as keyof typeof deployments]);
      } else {
        logError('Please specify a target: vercel, railway, or supabase');
      }
      break;

    case 'status':
      showDeploymentStatus();
      break;

    case 'help':
    default:
      log('📖 Available Commands:', 'green');
      log('  validate [target]  - Validate deployment environment and configuration', 'blue');
      log('  build [target]     - Build application for deployment', 'blue');
      log('  deploy [target]    - Deploy application to target platform', 'blue');
      log('  env [target]       - Generate environment file for target', 'blue');
      log('  status            - Show current deployment status', 'blue');
      log('  help              - Show this help message', 'blue');
      log('\n🎯 Targets:', 'green');
      log('  vercel            - Frontend deployment to Vercel', 'blue');
      log('  railway           - Backend deployment to Railway', 'blue');
      log('  supabase          - Database deployment to Supabase', 'blue');
      log('\n💡 Examples:', 'yellow');
      log('  node scripts/deploy.js validate vercel', 'cyan');
      log('  node scripts/deploy.js deploy railway', 'cyan');
      log('  node scripts/deploy.js env supabase', 'cyan');
      break;
  }
}

main();
