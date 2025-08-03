#!/usr/bin/env node

import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🚀 AI-BOS Bootstrap Script');
console.log('==========================\n');

interface BootstrapResult {
    success: boolean;
    errors: string[];
    warnings: string[];
}

async function runCommand(command: string, args: string[] = []): Promise<void> {
    return new Promise((resolve, reject) => {
        console.log(`Running: ${command} ${args.join(' ')}`);

        const child = spawn(command, args, { stdio: 'inherit' });

        child.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(`Command failed with exit code ${code}`));
            }
        });

        child.on('error', (error) => {
            reject(error);
        });
    });
}

function createEnvTemplate(): void {
    const envTemplate = `# AI-BOS Environment Configuration
# Copy this file to .env.local and fill in your values

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/aibos
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Authentication
JWT_SECRET=your_jwt_secret_key_here
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here

# AI Services
OPENAI_API_KEY=your_openai_api_key
OLLAMA_BASE_URL=http://localhost:11434

# Application
NODE_ENV=development
PORT=3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Monitoring
TELEMETRY_ENABLED=true
LOG_LEVEL=info

# Security
CORS_ORIGIN=http://localhost:3000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
`;

    const envPath = path.join(process.cwd(), '.env.template');
    fs.writeFileSync(envPath, envTemplate);
    console.log('✅ Created .env.template');
}

async function bootstrap(): Promise<BootstrapResult> {
    const result: BootstrapResult = {
        success: true,
        errors: [],
        warnings: []
    };

    try {
        console.log('📦 Installing dependencies...\n');

        try {
            await runCommand('pnpm', ['install']);
            console.log('✅ Dependencies installed');
        } catch (error) {
            console.log('❌ Failed to install dependencies');
            result.success = false;
            result.errors.push('Dependency installation failed');
        }

        console.log('\n🔧 Setting up environment...\n');

        // Create environment template
        createEnvTemplate();

        // Check if .env.local exists
        const envLocalPath = path.join(process.cwd(), '.env.local');
        if (!fs.existsSync(envLocalPath)) {
            console.log('⚠️  .env.local not found. Please copy .env.template to .env.local and configure your values.');
            result.warnings.push('Environment file not configured');
        } else {
            console.log('✅ Environment file found');
        }

        console.log('\n🧪 Running validation...\n');

        try {
            await runCommand('node', ['scripts/validate.js']);
            console.log('✅ Validation passed');
        } catch (error) {
            console.log('❌ Validation failed');
            result.success = false;
            result.errors.push('Validation failed');
        }

        console.log('\n📊 Bootstrap Summary');
        console.log('===================');

        if (result.success) {
            console.log('✅ Bootstrap completed successfully!');
            console.log('\n🎯 Next steps:');
            console.log('  1. Configure your .env.local file');
            console.log('  2. Run: pnpm dev');
            console.log('  3. Open: http://localhost:3000');
        } else {
            console.log('❌ Bootstrap failed with errors:');
            result.errors.forEach(error => console.log(`  - ${error}`));
        }

        if (result.warnings.length > 0) {
            console.log('\n⚠️  Warnings:');
            result.warnings.forEach(warning => console.log(`  - ${warning}`));
        }

    } catch (error) {
        console.error('💥 Bootstrap script failed:', error);
        result.success = false;
        result.errors.push(`Script error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
}

// Run bootstrap if called directly
if (require.main === module) {
    bootstrap().then(result => {
        process.exit(result.success ? 0 : 1);
    }).catch(error => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
}

export { bootstrap };
export type { BootstrapResult };
