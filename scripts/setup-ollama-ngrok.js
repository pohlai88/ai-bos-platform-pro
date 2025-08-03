#!/usr/bin/env node

/**
 * 🏠 AI-BOS Ollama ngrok Setup
 *
 * Sets up Ollama with ngrok for development/testing
 */

import { execSync } from 'child_process';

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

function checkOllamaStatus() {
    try {
        execSync('ollama --version', { stdio: 'ignore' });
        logSuccess('Ollama is installed');
        return true;
    } catch (error) {
        logError('Ollama is not installed or not in PATH');
        return false;
    }
}

function checkNgrokStatus() {
    try {
        execSync('ngrok --version', { stdio: 'ignore' });
        logSuccess('ngrok is installed');
        return true;
    } catch (error) {
        logError('ngrok is not installed');
        return false;
    }
}

function installNgrok() {
    logStep('📦', 'Installing ngrok...');

    try {
        execSync('npm install -g ngrok', { stdio: 'inherit' });
        logSuccess('ngrok installed successfully');
        return true;
    } catch (error) {
        logError('Failed to install ngrok');
        logInfo('Please install ngrok manually: https://ngrok.com/download');
        return false;
    }
}

function showSetupSteps() {
    logStep('📋', 'Ollama + ngrok Setup Steps');

    logInfo('1. Start Ollama locally:');
    log('   ollama serve', 'cyan');

    logInfo('2. In a new terminal, create ngrok tunnel:');
    log('   ngrok http 11434', 'cyan');

    logInfo('3. Copy the ngrok URL (e.g., https://abc123.ngrok.io)');

    logInfo('4. Update your environment variables:');
    log('   NEXT_PUBLIC_OLLAMA_BASE_URL=https://your-ngrok-url', 'cyan');
    log('   OLLAMA_BASE_URL=https://your-ngrok-url', 'cyan');

    logInfo('5. Test the connection:');
    log('   curl https://your-ngrok-url/api/tags', 'cyan');
}

function showUsageInstructions() {
    logStep('💡', 'Usage Instructions');

    logInfo('For Development:');
    log('   • Keep Ollama running locally', 'blue');
    log('   • Use ngrok for external access', 'blue');
    log('   • Free and easy to set up', 'blue');

    logInfo('For Production:');
    log('   • Use Railway hosting (recommended)', 'blue');
    log('   • Or use DigitalOcean/AWS', 'blue');
    log('   • More reliable and scalable', 'blue');

    logWarning('Important Notes:');
    log('   • ngrok URLs change on each restart', 'yellow');
    log('   • Keep your computer running', 'yellow');
    log('   • Not suitable for production', 'yellow');
}

function main() {
    log('🏠 AI-BOS Ollama ngrok Setup', 'bright');
    log('============================\n', 'bright');

    const ollamaInstalled = checkOllamaStatus();
    const ngrokInstalled = checkNgrokStatus();

    if (!ollamaInstalled) {
        logError('Please install Ollama first: https://ollama.ai/download');
        return;
    }

    if (!ngrokInstalled) {
        logWarning('ngrok is not installed');
        const install = installNgrok();
        if (!install) {
            return;
        }
    }

    showSetupSteps();
    showUsageInstructions();

    logStep('🎯', 'Quick Start Commands');
    log('Terminal 1 (Ollama):', 'cyan');
    log('  ollama serve', 'green');

    log('Terminal 2 (ngrok):', 'cyan');
    log('  ngrok http 11434', 'green');

    log('Terminal 3 (test):', 'cyan');
    log('  curl https://your-ngrok-url/api/tags', 'green');
}

main();
