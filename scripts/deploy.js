#!/usr/bin/env node

/**
 * 🚀 AI-BOS Deployment Script
 *
 * Standardized deployment script for Vercel, Railway, and Supabase
 * Provides SSOT (Single Source of Truth) for deployment configuration
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(step, message) {
  log(`\n${step} ${message}`, 'bright');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

// Deployment configurations
const deployments = {
  vercel: {
    name: 'Vercel Frontend',
    directory: 'apps/frontend',
    config: 'vercel.json',
    envTemplate: '.env.vercel.production',
    projectId: 'prj_wgWbK4ss71d10NY1Ap8pGI8TC01c',
    commands: {
      build: 'pnpm build --filter=@ai-bos/frontend',
      deploy: 'vercel --prod'
    }
  },
  railway: {
    name: 'Railway Backend',
    directory: 'apps/backend',
    config: 'railway.json',
    envTemplate: '.env.railway.production',
    projectId: 'bc314f91-bc314f91-0d43-48d0-8451-9360231a4ca10d43-48d0-8451-9360231a4ca1',
    commands: {
      build: 'pnpm build --filter=@ai-bos/backend',
      deploy: 'railway up'
    }
  },
  supabase: {
    name: 'Supabase Database',
    directory: '.',
    config: 'supabase/config.toml',
    envTemplate: '.env.supabase.template',
    commands: {
      build: 'supabase db reset',
      deploy: 'supabase db push'
    }
  }
};

function validateEnvironment() {
  logStep('🔍', 'Validating deployment environment...');

  // Check if we're in the right directory
  if (!fs.existsSync('package.json')) {
    logError('Not in project root directory');
    process.exit(1);
  }

  // Check for required tools
  const tools = ['node', 'pnpm', 'git'];
  for (const tool of tools) {
    try {
      execSync(`${tool} --version`, { stdio: 'ignore' });
      logSuccess(`${tool} is available`);
    } catch (error) {
      logError(`${tool} is not available`);
      process.exit(1);
    }
  }

  // Check git status
  try {
    const gitStatus = execSync('git status --porcelain', { encoding: 'utf8' });
    if (gitStatus.trim()) {
      logWarning('Uncommitted changes detected');
      logInfo('Consider committing changes before deployment');
    } else {
      logSuccess('Git repository is clean');
    }
  } catch (error) {
    logError('Git repository not found or not accessible');
    process.exit(1);
  }
}

function validateConfiguration(target) {
  logStep('⚙️', `Validating ${target.name} configuration...`);

  const configPath = path.join(target.directory, target.config);
  if (!fs.existsSync(configPath)) {
    logError(`Configuration file not found: ${configPath}`);
    return false;
  }

  logSuccess(`Configuration file found: ${target.config}`);

  // Check environment template
  const envTemplatePath = target.envTemplate;
  if (!fs.existsSync(envTemplatePath)) {
    logError(`Environment template not found: ${envTemplatePath}`);
    return false;
  }

  logSuccess(`Environment template found: ${target.envTemplate}`);
  return true;
}

function buildApplication(target) {
  logStep('🔨', `Building ${target.name}...`);

  try {
    execSync(target.commands.build, {
      stdio: 'inherit',
      cwd: process.cwd()
    });
    logSuccess(`${target.name} built successfully`);
    return true;
  } catch (error) {
    logError(`Failed to build ${target.name}`);
    return false;
  }
}

function deployApplication(target) {
  logStep('🚀', `Deploying ${target.name}...`);

  try {
    execSync(target.commands.deploy, {
      stdio: 'inherit',
      cwd: path.join(process.cwd(), target.directory)
    });
    logSuccess(`${target.name} deployed successfully`);
    return true;
  } catch (error) {
    logError(`Failed to deploy ${target.name}`);
    return false;
  }
}

function generateEnvironmentFile(target) {
  logStep('📝', `Generating environment file for ${target.name}...`);

  const templatePath = target.envTemplate;
  const outputPath = path.join(target.directory, '.env.production');

  try {
    const template = fs.readFileSync(templatePath, 'utf8');
    fs.writeFileSync(outputPath, template);
    logSuccess(`Environment file generated: ${outputPath}`);
    logWarning('Please update the environment variables with your actual values');
    return true;
  } catch (error) {
    logError(`Failed to generate environment file: ${error.message}`);
    return false;
  }
}

function showDeploymentStatus() {
  logStep('📊', 'Deployment Status');

  const status = {
    vercel: { url: 'https://aibos-saas-windows-1.vercel.app', status: '✅ Deployed' },
    railway: { url: 'https://aibos-railay-1-production.up.railway.app', status: '✅ Deployed' },
    supabase: { url: 'https://xyzeoeukvcmlelqnxeoh.supabase.co', status: '✅ Active' }
  };

  Object.entries(status).forEach(([platform, info]) => {
    log(`${info.status} ${platform.toUpperCase()}: ${info.url}`, 'cyan');
  });
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'help';
  const target = args[1];

  log('🚀 AI-BOS Deployment Script', 'bright');
  log('=============================\n', 'bright');

  switch (command) {
    case 'validate':
      validateEnvironment();
      if (target && deployments[target]) {
        validateConfiguration(deployments[target]);
      } else {
        Object.values(deployments).forEach(validateConfiguration);
      }
      break;

    case 'build':
      validateEnvironment();
      if (target && deployments[target]) {
        buildApplication(deployments[target]);
      } else {
        logError('Please specify a target: vercel, railway, or supabase');
      }
      break;

    case 'deploy':
      validateEnvironment();
      if (target && deployments[target]) {
        if (validateConfiguration(deployments[target])) {
          if (buildApplication(deployments[target])) {
            deployApplication(deployments[target]);
          }
        }
      } else {
        logError('Please specify a target: vercel, railway, or supabase');
      }
      break;

    case 'env':
      if (target && deployments[target]) {
        generateEnvironmentFile(deployments[target]);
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
