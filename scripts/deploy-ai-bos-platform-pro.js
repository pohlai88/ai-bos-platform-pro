#!/usr/bin/env node

/**
 * 🚀 ai-bos-platform-pro Deployment Script
 * 
 * Fresh deployment script for ai-bos-platform-pro
 */

import { execSync } from 'child_process';
import fs from 'fs';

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

async function deployToVercel() {
  logHeader('Deploying to Vercel');
  
  try {
    logInfo('Creating new Vercel project...');
    execSync('vercel --yes', { stdio: 'inherit' });
    logSuccess('Vercel project created successfully');
    
    logInfo('Setting environment variables...');
    execSync('vercel env pull .env.vercel.local', { stdio: 'inherit' });
    logSuccess('Environment variables set');
    
    logInfo('Deploying to production...');
    execSync('vercel --prod', { stdio: 'inherit' });
    logSuccess('Deployed to Vercel successfully');
    
  } catch (error) {
    logError(`Vercel deployment failed: ${error.message}`);
  }
}

async function deployToRailway() {
  logHeader('Deploying to Railway');
  
  try {
    logInfo('Creating new Railway project...');
    execSync('railway init', { stdio: 'inherit' });
    logSuccess('Railway project created successfully');
    
    logInfo('Setting environment variables...');
    execSync('railway variables pull .env.railway.local', { stdio: 'inherit' });
    logSuccess('Environment variables set');
    
    logInfo('Deploying to Railway...');
    execSync('railway up', { stdio: 'inherit' });
    logSuccess('Deployed to Railway successfully');
    
  } catch (error) {
    logError(`Railway deployment failed: ${error.message}`);
  }
}

async function main() {
  logHeader(`${newProjectName} Fresh Deployment`);
  
  const command = process.argv[2];
  
  switch (command) {
    case 'vercel':
      await deployToVercel();
      break;
    case 'railway':
      await deployToRailway();
      break;
    case 'all':
      await deployToVercel();
      await deployToRailway();
      break;
    default:
      logInfo('Usage: node deploy-ai-bos-platform-pro.js [vercel|railway|all]');
      logInfo('  vercel  - Deploy frontend to Vercel');
      logInfo('  railway - Deploy backend to Railway');
      logInfo('  all     - Deploy to both platforms');
  }
}

main();
