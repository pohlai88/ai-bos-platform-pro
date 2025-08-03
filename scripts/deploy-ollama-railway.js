#!/usr/bin/env node

/**
 * 🚀 AI-BOS Ollama Railway CLI Deployment
 * 
 * Automates Railway CLI deployment for Ollama hosting
 */

import { execSync } from 'child_process';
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

function checkRailwayCLI() {
  try {
    execSync('railway --version', { stdio: 'ignore' });
    logSuccess('Railway CLI is installed');
    return true;
  } catch (error) {
    logError('Railway CLI is not installed');
    return false;
  }
}

function installRailwayCLI() {
  logStep('📦', 'Installing Railway CLI...');
  
  try {
    execSync('npm install -g @railway/cli', { stdio: 'inherit' });
    logSuccess('Railway CLI installed successfully');
    return true;
  } catch (error) {
    logError('Failed to install Railway CLI');
    logInfo('Please install manually: npm install -g @railway/cli');
    return false;
  }
}

function checkLoginStatus() {
  try {
    execSync('railway whoami', { stdio: 'ignore' });
    logSuccess('Logged into Railway');
    return true;
  } catch (error) {
    logWarning('Not logged into Railway');
    return false;
  }
}

function loginToRailway() {
  logStep('🔐', 'Logging into Railway...');
  
  try {
    execSync('railway login', { stdio: 'inherit' });
    logSuccess('Successfully logged into Railway');
    return true;
  } catch (error) {
    logError('Failed to login to Railway');
    return false;
  }
}

function createOllamaProject() {
  logStep('🚀', 'Creating Ollama Railway project...');
  
  try {
    // Change to ollama-railway directory
    const ollamaDir = path.join(process.cwd(), 'ollama-railway');
    
    if (!fs.existsSync(ollamaDir)) {
      logError('ollama-railway directory not found');
      logInfo('Run "pnpm ollama:setup-railway" first');
      return false;
    }
    
    // Change to ollama-railway directory
    process.chdir(ollamaDir);
    
    // Initialize Railway project
    logInfo('Initializing Railway project...');
    execSync('railway init --name ai-bos-ollama', { stdio: 'inherit' });
    
    logSuccess('Railway project created successfully');
    return true;
  } catch (error) {
    logError(`Failed to create Railway project: ${error.message}`);
    return false;
  }
}

function deployToRailway() {
  logStep('🚀', 'Deploying Ollama to Railway...');
  
  try {
    logInfo('Deploying to Railway...');
    execSync('railway up', { stdio: 'inherit' });
    
    logSuccess('Deployment completed successfully');
    return true;
  } catch (error) {
    logError(`Deployment failed: ${error.message}`);
    return false;
  }
}

function getProjectURL() {
  logStep('🔗', 'Getting project URL...');
  
  try {
    const output = execSync('railway status', { encoding: 'utf8' });
    logInfo('Project status:');
    log(output, 'cyan');
    
    // Try to extract URL from status
    const urlMatch = output.match(/https:\/\/[^\s]+\.up\.railway\.app/);
    if (urlMatch) {
      logSuccess(`Project URL: ${urlMatch[0]}`);
      return urlMatch[0];
    } else {
      logWarning('Could not extract URL from status');
      logInfo('Check Railway dashboard for the URL');
      return null;
    }
  } catch (error) {
    logError(`Failed to get project status: ${error.message}`);
    return null;
  }
}

function showEnvironmentVariables() {
  logStep('⚙️', 'Setting up environment variables...');
  
  logInfo('Setting environment variables in Railway...');
  
  try {
    // Set environment variables using the correct syntax
    execSync('railway variables OLLAMA_HOST=0.0.0.0', { stdio: 'inherit' });
    execSync('railway variables OLLAMA_ORIGINS=*', { stdio: 'inherit' });
    execSync('railway variables OLLAMA_MODELS=llama2,codellama,mistral', { stdio: 'inherit' });
    
    logSuccess('Environment variables set successfully');
    return true;
  } catch (error) {
    logError(`Failed to set environment variables: ${error.message}`);
    return false;
  }
}

function showNextSteps(projectURL) {
  logStep('📋', 'Next Steps');
  
  if (projectURL) {
    logSuccess('Your Ollama Railway project is ready!');
    logInfo(`Project URL: ${projectURL}`);
    
    logInfo('Update your environment variables:');
    log(`NEXT_PUBLIC_OLLAMA_BASE_URL=${projectURL}`, 'cyan');
    log(`OLLAMA_BASE_URL=${projectURL}`, 'cyan');
    
    logInfo('Test the connection:');
    log(`curl ${projectURL}/api/tags`, 'cyan');
  } else {
    logInfo('Check your Railway dashboard for the project URL');
  }
  
  logInfo('Deploy your AI-BOS platform:');
  log('pnpm deploy:deploy vercel', 'cyan');
  log('pnpm deploy:deploy railway', 'cyan');
}

function main() {
  log('🚀 AI-BOS Ollama Railway CLI Deployment', 'bright');
  log('========================================\n', 'bright');
  
  // Check Railway CLI
  let railwayInstalled = checkRailwayCLI();
  if (!railwayInstalled) {
    railwayInstalled = installRailwayCLI();
    if (!railwayInstalled) {
      return;
    }
  }
  
  // Check login status
  let loggedIn = checkLoginStatus();
  if (!loggedIn) {
    loggedIn = loginToRailway();
    if (!loggedIn) {
      return;
    }
  }
  
  // Create project
  const projectCreated = createOllamaProject();
  if (!projectCreated) {
    return;
  }
  
  // Set environment variables
  const envSet = showEnvironmentVariables();
  if (!envSet) {
    return;
  }
  
  // Deploy
  const deployed = deployToRailway();
  if (!deployed) {
    return;
  }
  
  // Get project URL
  const projectURL = getProjectURL();
  
  // Show next steps
  showNextSteps(projectURL);
  
  logStep('🎉', 'Deployment Complete!');
  logInfo('Your Ollama is now hosted on Railway and ready for production!');
}

main(); 