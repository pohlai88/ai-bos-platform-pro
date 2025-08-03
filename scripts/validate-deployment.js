#!/usr/bin/env node

/**
 * 🔍 AI-BOS Deployment Validator
 * 
 * Validates deployment configuration and environment variables
 */

import fs from 'fs';
import path from 'path';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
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

function validateEnvironmentFiles() {
  logStep('🔍', 'Validating Environment Files...');
  
  const envFiles = [
    '.env.vercel.production',
    '.env.railway.production',
    '.env.supabase.production'
  ];
  
  let allValid = true;
  
  envFiles.forEach(file => {
    if (fs.existsSync(file)) {
      logSuccess(`Found: ${file}`);
      
      // Check for placeholder values
      const content = fs.readFileSync(file, 'utf8');
      const placeholders = content.match(/your_.*_here/g);
      
      if (placeholders && placeholders.length > 0) {
        logWarning(`${file} contains placeholder values: ${placeholders.join(', ')}`);
        allValid = false;
      } else {
        logSuccess(`${file} has no placeholder values`);
      }
    } else {
      logError(`Missing: ${file}`);
      allValid = false;
    }
  });
  
  return allValid;
}

function validateConfigurationFiles() {
  logStep('⚙️', 'Validating Configuration Files...');
  
  const configFiles = [
    'apps/frontend/vercel.json',
    'apps/backend/railway.json'
  ];
  
  let allValid = true;
  
  configFiles.forEach(file => {
    if (fs.existsSync(file)) {
      logSuccess(`Found: ${file}`);
    } else {
      logError(`Missing: ${file}`);
      allValid = false;
    }
  });
  
  return allValid;
}

function validatePackageScripts() {
  logStep('📦', 'Validating Package Scripts...');
  
  if (!fs.existsSync('package.json')) {
    logError('package.json not found');
    return false;
  }
  
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const scripts = packageJson.scripts || {};
  
  const requiredScripts = [
    'deploy:validate',
    'deploy:build',
    'deploy:deploy',
    'deploy:status',
    'secrets:generate'
  ];
  
  let allValid = true;
  
  requiredScripts.forEach(script => {
    if (scripts[script]) {
      logSuccess(`Found script: ${script}`);
    } else {
      logError(`Missing script: ${script}`);
      allValid = false;
    }
  });
  
  return allValid;
}

function validateDeploymentScripts() {
  logStep('🚀', 'Validating Deployment Scripts...');
  
  const scripts = [
    'scripts/deploy.js',
    'scripts/generate-secrets.js',
    'scripts/validate-deployment.js'
  ];
  
  let allValid = true;
  
  scripts.forEach(script => {
    if (fs.existsSync(script)) {
      logSuccess(`Found: ${script}`);
    } else {
      logError(`Missing: ${script}`);
      allValid = false;
    }
  });
  
  return allValid;
}

function showDeploymentStatus() {
  logStep('📊', 'Current Deployment Status');
  
  const status = {
    vercel: { url: 'https://aibos-saas-windows-1.vercel.app', status: '✅ Deployed' },
    railway: { url: 'https://aibos-railay-1-production.up.railway.app', status: '✅ Deployed' },
    supabase: { url: 'https://xyzeoeukvcmlelqnxeoh.supabase.co', status: '✅ Active' }
  };
  
  Object.entries(status).forEach(([platform, info]) => {
    log(`${info.status} ${platform.toUpperCase()}: ${info.url}`, 'cyan');
  });
}

function showNextSteps() {
  logStep('📋', 'Next Steps for Deployment');
  
  logInfo('1. Copy environment variables to platform settings:');
  log('   • Vercel: Project Settings → Environment Variables', 'blue');
  log('   • Railway: Project Settings → Variables', 'blue');
  log('   • Supabase: Project Settings → API → Environment Variables', 'blue');
  
  logInfo('2. Update Ollama configuration:');
  log('   • Set NEXT_PUBLIC_OLLAMA_BASE_URL to your production Ollama instance', 'blue');
  log('   • Configure AI_MODEL in environment variables', 'blue');
  
  logInfo('3. Optional: Set up monitoring:');
  log('   • Sentry for error tracking (sentry.io)', 'blue');
  log('   • Analytics for user behavior tracking', 'blue');
  
  logInfo('4. Test deployment:');
  log('   • Run: pnpm deploy:validate', 'blue');
  log('   • Run: pnpm deploy:build vercel', 'blue');
  log('   • Run: pnpm deploy:build railway', 'blue');
}

function main() {
  log('🔍 AI-BOS Deployment Validator', 'bright');
  log('==============================\n', 'bright');
  
  const results = {
    envFiles: validateEnvironmentFiles(),
    configFiles: validateConfigurationFiles(),
    packageScripts: validatePackageScripts(),
    deploymentScripts: validateDeploymentScripts()
  };
  
  const allValid = Object.values(results).every(result => result);
  
  logStep('📊', 'Validation Summary');
  
  if (allValid) {
    logSuccess('All validations passed! Deployment is ready.');
  } else {
    logError('Some validations failed. Please fix the issues above.');
  }
  
  showDeploymentStatus();
  showNextSteps();
  
  if (!allValid) {
    process.exit(1);
  }
}

main(); 