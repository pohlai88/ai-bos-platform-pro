#!/usr/bin/env tsx

import fs from 'fs';

// Test environment variable access and validation

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  bright: '\x1b[1m',
};

function log(message: string, color: keyof typeof colors = 'reset'): void {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function testEnvFileAccess(): void {
  log('🧪 Testing Environment File Access', 'bright');
  log('=====================================\n', 'bright');

  const envFiles = [
    '.env.local',
    '.env.example',
    '.env.template',
    'apps/frontend/.env.local',
    'apps/backend/.env.local',
  ];

  let accessibleCount = 0;
  let totalCount = envFiles.length;

  envFiles.forEach((filePath) => {
    try {
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        log(`✅ ${filePath} - ${stats.size} bytes`, 'green');
        accessibleCount++;
      } else {
        log(`❌ ${filePath} - Not found`, 'red');
      }
    } catch (error) {
      log(
        `❌ ${filePath} - Error: ${error instanceof Error ? error.message : String(error)}`,
        'red'
      );
    }
  });

  log(`\n📊 Results: ${accessibleCount}/${totalCount} files accessible`, 'blue');

  if (accessibleCount === totalCount) {
    log('🎉 All environment files are accessible!', 'green');
    log('💡 You should now be able to see .env files in Cursor', 'yellow');
  } else {
    log('⚠️  Some files are not accessible', 'yellow');
    log('💡 Check .cursorignore and .cursorrules configuration', 'yellow');
  }

  // Test if we can read content
  log('\n📄 Testing file content access:', 'bright');
  try {
    const content = fs.readFileSync('.env.local', 'utf8');
    const lines = content.split('\n').length;
    log(`✅ .env.local content readable - ${lines} lines`, 'green');
  } catch (error) {
    log(
      `❌ Cannot read .env.local content: ${error instanceof Error ? error.message : String(error)}`,
      'red'
    );
  }
}

testEnvFileAccess();
