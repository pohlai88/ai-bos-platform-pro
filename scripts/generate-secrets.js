#!/usr/bin/env node

/**
 * 🔐 AI-BOS Secret Generator
 *
 * Generates secure production secrets for missing environment variables
 */

import crypto from 'crypto';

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

function generateSecret(length = 64) {
    return crypto.randomBytes(length).toString('hex');
}

function generateBase64Secret(length = 32) {
    return crypto.randomBytes(length).toString('base64');
}

function main() {
    log('🔐 AI-BOS Production Secret Generator', 'bright');
    log('=====================================\n', 'bright');

    log('📋 Generated Production Secrets:', 'green');
    log('================================\n', 'green');

    // Generate JWT Secret (64 bytes = 128 hex characters)
    const jwtSecret = generateSecret(64);
    log(`JWT_SECRET=${jwtSecret}`, 'cyan');

    // Generate App Encryption Key (32 bytes = 64 hex characters)
    const encryptionKey = generateSecret(32);
    log(`ENCRYPTION_KEY=${encryptionKey}`, 'cyan');

    // Generate API Key (32 bytes base64)
    const apiKey = generateBase64Secret(32);
    log(`API_KEY=${apiKey}`, 'cyan');

    // Generate Session Secret (32 bytes base64)
    const sessionSecret = generateBase64Secret(32);
    log(`SESSION_SECRET=${sessionSecret}`, 'cyan');

    // Generate CSRF Token Secret (32 bytes base64)
    const csrfSecret = generateBase64Secret(32);
    log(`CSRF_SECRET=${csrfSecret}`, 'cyan');

    log('\n⚠️  IMPORTANT SECURITY NOTES:', 'yellow');
    log('============================', 'yellow');
    log('• Store these secrets securely in your platform environment variables', 'blue');
    log('• Never commit these secrets to version control', 'red');
    log('• Rotate these secrets regularly (every 90 days recommended)', 'blue');
    log('• Use different secrets for each environment (staging/production)', 'blue');

    log('\n📝 Next Steps:', 'green');
    log('==============', 'green');
    log('1. Copy these secrets to your platform environment variables', 'blue');
    log('2. Update your .env files with these values', 'blue');
    log('3. Test your application with the new secrets', 'blue');
    log('4. Monitor for any authentication issues', 'blue');

    log('\n🔗 Platform Environment Variable Setup:', 'green');
    log('=====================================', 'green');
    log('• Vercel: Project Settings → Environment Variables', 'cyan');
    log('• Railway: Project Settings → Variables', 'cyan');
    log('• Supabase: Project Settings → API → Environment Variables', 'cyan');
}

main();
