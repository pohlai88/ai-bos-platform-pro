#!/usr/bin/env node

/**
 * 🐙 ai-bos-platform-pro GitHub Repository Setup
 */

import { execSync } from 'child_process';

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

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function logHeader(message) {
  log(`\n${'='.repeat(60)}`, 'cyan');
  log(`🎯 ${message}`, 'bright');
  log(`${'='.repeat(60)}`, 'cyan');
}

async function setupGitHub() {
  logHeader('Setting up GitHub Repository');
  
  try {
    logInfo('Initializing new git repository...');
    execSync('git init', { stdio: 'inherit' });
    
    logInfo('Adding all files...');
    execSync('git add .', { stdio: 'inherit' });
    
    logInfo('Creating initial commit...');
    execSync('git commit -m "Initial commit: ai-bos-platform-pro - AI-BOS Platform"', { stdio: 'inherit' });
    
    logSuccess('Git repository initialized successfully');
    
    logInfo('Next steps:');
    logInfo('1. Create a new repository on GitHub: https://github.com/new');
    logInfo('2. Repository name: ai-bos-platform-pro');
    logInfo('3. Make it private or public as needed');
    logInfo('4. Run: git remote add origin https://github.com/YOUR_USERNAME/ai-bos-platform-pro.git');
    logInfo('5. Run: git push -u origin main');
    
  } catch (error) {
    logError(`GitHub setup failed: ${error.message}`);
  }
}

setupGitHub();
