#!/usr/bin/env node

/**
 * 🚀 AI-BOS Environment File Manager
 *
 * Temporary development tool to view and manage .env files
 * for easy reference during development.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ANSI color codes for console output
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

function findEnvFiles() {
    const envFiles = [];

    // Root level .env files
    const rootEnvFiles = [
        '.env.example',
        '.env.local',
        '.env.production',
        '.env.staging',
        '.env.template',
        '.env.validation.json'
    ];

    rootEnvFiles.forEach(file => {
        if (fs.existsSync(file)) {
            envFiles.push({ path: file, type: 'root' });
        }
    });

    // App-specific .env files
    const apps = ['apps/frontend', 'apps/backend', 'apps/admin-dashboard'];
    apps.forEach(appDir => {
        const envLocalPath = path.join(appDir, '.env.local');
        if (fs.existsSync(envLocalPath)) {
            envFiles.push({ path: envLocalPath, type: 'app' });
        }
    });

    return envFiles;
}

function displayEnvFile(filePath, showContent = false) {
    log(`\n📁 ${filePath}`, 'cyan');

    if (!fs.existsSync(filePath)) {
        log('  ❌ File not found', 'red');
        return;
    }

    const stats = fs.statSync(filePath);
    log(`  📊 Size: ${stats.size} bytes`, 'blue');
    log(`  📅 Modified: ${stats.mtime.toLocaleString()}`, 'blue');

    if (showContent) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            log('  📄 Content:', 'yellow');
            console.log('  ' + content.split('\n').join('\n  '));
        } catch (error) {
            log(`  ❌ Error reading file: ${error.message}`, 'red');
        }
    }
}

function main() {
    const args = process.argv.slice(2);
    const command = args[0] || 'list';

    log('🚀 AI-BOS Environment File Manager', 'bright');
    log('=====================================\n', 'bright');

    switch (command) {
        case 'list':
            log('📋 Available Environment Files:', 'green');
            const envFiles = findEnvFiles();

            if (envFiles.length === 0) {
                log('  No .env files found', 'yellow');
                return;
            }

            envFiles.forEach((file, index) => {
                log(`  ${index + 1}. ${file.path} (${file.type})`, 'blue');
            });

            log(`\n💡 Use 'node scripts/env-manager.js view <filename>' to view content`, 'yellow');
            log(`💡 Use 'node scripts/env-manager.js all' to view all files`, 'yellow');
            break;

        case 'view':
            const filename = args[1];
            if (!filename) {
                log('❌ Please specify a filename', 'red');
                log('Usage: node scripts/env-manager.js view <filename>', 'yellow');
                return;
            }

            displayEnvFile(filename, true);
            break;

        case 'all':
            log('📄 Viewing all environment files:', 'green');
            const allEnvFiles = findEnvFiles();

            allEnvFiles.forEach(file => {
                displayEnvFile(file.path, true);
            });
            break;

        case 'help':
            log('📖 Environment Manager Commands:', 'green');
            log('  list  - List all available .env files', 'blue');
            log('  view <filename> - View content of specific file', 'blue');
            log('  all   - View content of all .env files', 'blue');
            log('  help  - Show this help message', 'blue');
            break;

        default:
            log(`❌ Unknown command: ${command}`, 'red');
            log('Use "node scripts/env-manager.js help" for available commands', 'yellow');
    }
}

// Security warning
log('\n⚠️  SECURITY WARNING:', 'red');
log('This tool provides access to environment files for development reference only.', 'yellow');
log('Environment files may contain sensitive information like API keys and secrets.', 'yellow');
log('Never commit actual .env files to version control.\n', 'yellow');

main();
