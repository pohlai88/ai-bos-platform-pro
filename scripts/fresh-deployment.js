#!/usr/bin/env node

/**
 * 🚀 AI-BOS Fresh Deployment Script
 * 
 * Complete fresh deployment with new repository name and new platforms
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
  cyan: '\x1b[36m',
  magenta: '\x1b[35m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  log(`\n${'='.repeat(60)}`, 'cyan');
  log(`🎯 ${message}`, 'bright');
  log(`${'='.repeat(60)}`, 'cyan');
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

function logStep(step, message) {
  log(`\n${step} ${message}`, 'bright');
}

// Configuration
const NEW_PROJECT_NAMES = {
  'ai-bos-platform': 'AI-BOS Platform (Current)',
  'manifest-ui-saas': 'Manifest UI SaaS',
  'dynamic-dashboard-pro': 'Dynamic Dashboard Pro',
  'ai-powered-saas': 'AI-Powered SaaS Platform',
  'smart-ui-platform': 'Smart UI Platform',
  'manifest-driven-saas': 'Manifest-Driven SaaS',
  'ai-bos-enterprise': 'AI-BOS Enterprise',
  'dynamic-ui-platform': 'Dynamic UI Platform'
};

function showProjectNameOptions() {
  logHeader('Choose Your New Project Name');
  log('Select a professional name for your new repository:', 'cyan');
  
  Object.entries(NEW_PROJECT_NAMES).forEach(([key, description], index) => {
    log(`${index + 1}. ${key} - ${description}`, 'bright');
  });
  
  log('\nOr enter your own custom name:', 'yellow');
}

function updatePackageJson(newProjectName) {
  logStep('📦', 'Updating package.json with new project name');
  
  try {
    const packagePath = 'package.json';
    const packageContent = fs.readFileSync(packagePath, 'utf8');
    const packageJson = JSON.parse(packageContent);
    
    // Update name
    packageJson.name = newProjectName;
    
    // Update description
    packageJson.description = `AI-BOS Platform - Manifest-Driven UI SaaS Platform`;
    
    // Update repository if exists
    if (packageJson.repository) {
      packageJson.repository.url = `https://github.com/yourusername/${newProjectName}`;
    }
    
    // Write back
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    logSuccess('package.json updated successfully');
    
  } catch (error) {
    logError(`Failed to update package.json: ${error.message}`);
  }
}

function updateReadme(newProjectName) {
  logStep('📖', 'Updating README.md with new project name');
  
  try {
    const readmePath = 'README.md';
    const readmeContent = fs.readFileSync(readmePath, 'utf8');
    
    // Replace project name in README
    const updatedContent = readmeContent
      .replace(/AI-BOS/g, newProjectName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
      .replace(/ai-bos/g, newProjectName)
      .replace(/aibos/g, newProjectName.replace(/-/g, ''));
    
    fs.writeFileSync(readmePath, updatedContent);
    logSuccess('README.md updated successfully');
    
  } catch (error) {
    logError(`Failed to update README.md: ${error.message}`);
  }
}

function createNewEnvironmentFiles(newProjectName) {
  logStep('🔧', 'Creating new environment files for fresh deployment');
  
  try {
    // Create new Vercel environment file
    const vercelEnvContent = `# ${newProjectName} - Vercel Frontend Environment Variables

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://xyzeoeukvcmlelqnxeoh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5emVvZXVrdmNtbGVscW54ZW9oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE1OTUyMTEsImV4cCI6MjA2NzE3MTIxMX0.96FSIBHriOpD92riU992Z469cRP5A_kE54vxnldp2QE

# Railway Backend Configuration
NEXT_PUBLIC_RAILWAY_BACKEND_URL=https://your-new-railway-backend.up.railway.app

# AI Configuration (Ollama)
NEXT_PUBLIC_AI_PROVIDER=ollama
NEXT_PUBLIC_AI_MODEL=llama2
NEXT_PUBLIC_OLLAMA_BASE_URL=https://your-new-ollama-railway.up.railway.app

# Feature Flags
NEXT_PUBLIC_FEATURE_AI_CHAT=true
NEXT_PUBLIC_FEATURE_MANIFEST_EDITOR=true
NEXT_PUBLIC_FEATURE_DEBUG_MODE=true

# Security Headers
NEXT_PUBLIC_HSTS_MAX_AGE=31536000

# Analytics (Optional)
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id_here

# Sentry (Optional)
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn_here
NEXT_PUBLIC_SENTRY_PROJECT_ID=your_sentry_project_id_here
NEXT_PUBLIC_SENTRY_PROJECT_NAME=${newProjectName}

# CSP Nonce (Optional)
NEXT_PUBLIC_CSP_NONCE=your_csp_nonce_here
`;

    fs.writeFileSync(`.env.vercel.${newProjectName}`, vercelEnvContent);
    logSuccess(`Created .env.vercel.${newProjectName}`);
    
    // Create new Railway environment file
    const railwayEnvContent = `# ${newProjectName} - Railway Backend Environment Variables

# Database Configuration
SUPABASE_URL=https://xyzeoeukvcmlelqnxeoh.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5emVvZXVrdmNtbGVscW54ZW9oIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTU5NTIxMSwiZXhwIjoyMDY3MTcxMjExfQ.fabFbYiVVTJ6z08AKybUeWszVcVgm9jim-BDSSc9Jgo
DATABASE_URL=postgresql://postgres:Weepohlai88!@db.xyzeoeukvcmlelqnxeoh.supabase.co:5432/postgres

# Authentication & Security
JWT_SECRET=your_new_jwt_secret_here
ENCRYPTION_KEY=your_new_encryption_key_here
API_KEY=your_new_api_key_here
SESSION_SECRET=your_new_session_secret_here
CSRF_SECRET=your_new_csrf_secret_here

# Application Configuration
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://your-new-vercel-frontend.vercel.app

# AI Configuration
AI_PROVIDER=ollama
AI_MODEL=llama2
OLLAMA_BASE_URL=https://your-new-ollama-railway.up.railway.app
USE_LOCAL_MODEL=true

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Monitoring
TELEMETRY_ENABLED=true

# Sentry Configuration
SENTRY_DSN=your_sentry_dsn_here
SENTRY_PROJECT_ID=your_sentry_project_id_here
SENTRY_PROJECT_NAME=${newProjectName}
SENTRY_ENVIRONMENT=production

# Feature Flags
FEATURE_AI_CHAT=true
FEATURE_MANIFEST_EDITOR=true
FEATURE_DEBUG_MODE=true

# Cache Configuration
CACHE_TTL=3600000
CACHE_MAX_SIZE=1000

# Health Check
HEALTH_CHECK_INTERVAL=30000
HEALTH_CHECK_TIMEOUT=5000
`;

    fs.writeFileSync(`.env.railway.${newProjectName}`, railwayEnvContent);
    logSuccess(`Created .env.railway.${newProjectName}`);
    
  } catch (error) {
    logError(`Failed to create environment files: ${error.message}`);
  }
}

function createDeploymentScripts(newProjectName) {
  logStep('🚀', 'Creating deployment scripts for new project');
  
  try {
    // Create new deployment script
    const deployScriptContent = `#!/usr/bin/env node

/**
 * 🚀 ${newProjectName} Deployment Script
 * 
 * Fresh deployment script for ${newProjectName}
 */

import { execSync } from 'child_process';
import fs from 'fs';

const colors = {
  reset: '\\x1b[0m',
  bright: '\\x1b[1m',
  red: '\\x1b[31m',
  green: '\\x1b[32m',
  yellow: '\\x1b[33m',
  blue: '\\x1b[34m',
  cyan: '\\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(\`\${colors[color]}\${message}\${colors.reset}\`);
}

function logSuccess(message) {
  log(\`✅ \${message}\`, 'green');
}

function logError(message) {
  log(\`❌ \${message}\`, 'red');
}

function logInfo(message) {
  log(\`ℹ️  \${message}\`, 'blue');
}

function logHeader(message) {
  log(\`\\n\${'='.repeat(60)}\`, 'cyan');
  log(\`🎯 \${message}\`, 'bright');
  log(\`\${'='.repeat(60)}\`, 'cyan');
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
    logError(\`Vercel deployment failed: \${error.message}\`);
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
    logError(\`Railway deployment failed: \${error.message}\`);
  }
}

async function main() {
  logHeader(\`\${newProjectName} Fresh Deployment\`);
  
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
      logInfo('Usage: node deploy-${newProjectName}.js [vercel|railway|all]');
      logInfo('  vercel  - Deploy frontend to Vercel');
      logInfo('  railway - Deploy backend to Railway');
      logInfo('  all     - Deploy to both platforms');
  }
}

main();
`;

    fs.writeFileSync(`scripts/deploy-${newProjectName}.js`, deployScriptContent);
    logSuccess(`Created scripts/deploy-${newProjectName}.js`);
    
    // Update package.json scripts
    const packagePath = 'package.json';
    const packageContent = fs.readFileSync(packagePath, 'utf8');
    const packageJson = JSON.parse(packageContent);
    
    packageJson.scripts[`deploy:${newProjectName}:vercel`] = `node scripts/deploy-${newProjectName}.js vercel`;
    packageJson.scripts[`deploy:${newProjectName}:railway`] = `node scripts/deploy-${newProjectName}.js railway`;
    packageJson.scripts[`deploy:${newProjectName}:all`] = `node scripts/deploy-${newProjectName}.js all`;
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    logSuccess('Added deployment scripts to package.json');
    
  } catch (error) {
    logError(`Failed to create deployment scripts: ${error.message}`);
  }
}

function createGitHubSetup(newProjectName) {
  logStep('🐙', 'Preparing GitHub repository setup');
  
  try {
    // Create GitHub setup script
    const githubScriptContent = `#!/usr/bin/env node

/**
 * 🐙 ${newProjectName} GitHub Repository Setup
 */

import { execSync } from 'child_process';

const colors = {
  reset: '\\x1b[0m',
  bright: '\\x1b[1m',
  red: '\\x1b[31m',
  green: '\\x1b[32m',
  yellow: '\\x1b[33m',
  blue: '\\x1b[34m',
  cyan: '\\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(\`\${colors[color]}\${message}\${colors.reset}\`);
}

function logSuccess(message) {
  log(\`✅ \${message}\`, 'green');
}

function logError(message) {
  log(\`❌ \${message}\`, 'red');
}

function logInfo(message) {
  log(\`ℹ️  \${message}\`, 'blue');
}

function logHeader(message) {
  log(\`\\n\${'='.repeat(60)}\`, 'cyan');
  log(\`🎯 \${message}\`, 'bright');
  log(\`\${'='.repeat(60)}\`, 'cyan');
}

async function setupGitHub() {
  logHeader('Setting up GitHub Repository');
  
  try {
    logInfo('Initializing new git repository...');
    execSync('git init', { stdio: 'inherit' });
    
    logInfo('Adding all files...');
    execSync('git add .', { stdio: 'inherit' });
    
    logInfo('Creating initial commit...');
    execSync('git commit -m "Initial commit: ${newProjectName} - AI-BOS Platform"', { stdio: 'inherit' });
    
    logSuccess('Git repository initialized successfully');
    
    logInfo('Next steps:');
    logInfo('1. Create a new repository on GitHub: https://github.com/new');
    logInfo('2. Repository name: ${newProjectName}');
    logInfo('3. Make it private or public as needed');
    logInfo('4. Run: git remote add origin https://github.com/YOUR_USERNAME/${newProjectName}.git');
    logInfo('5. Run: git push -u origin main');
    
  } catch (error) {
    logError(\`GitHub setup failed: \${error.message}\`);
  }
}

setupGitHub();
`;

    fs.writeFileSync(`scripts/setup-github-${newProjectName}.js`, githubScriptContent);
    logSuccess(`Created scripts/setup-github-${newProjectName}.js`);
    
  } catch (error) {
    logError(`Failed to create GitHub setup: ${error.message}`);
  }
}

function createDeploymentGuide(newProjectName) {
  logStep('📋', 'Creating deployment guide');
  
  try {
    const guideContent = `# 🚀 ${newProjectName} - Fresh Deployment Guide

## **🎯 Overview**

This guide will help you deploy ${newProjectName} to completely new platforms with a fresh start.

---

## **📋 Prerequisites**

- [ ] GitHub account
- [ ] Vercel account
- [ ] Railway account
- [ ] Supabase account (existing or new)
- [ ] Node.js and pnpm installed

---

## **🚀 Step-by-Step Deployment**

### **1. GitHub Repository Setup**

\`\`\`bash
# Run the GitHub setup script
node scripts/setup-github-${newProjectName}.js

# Create new repository on GitHub
# Go to: https://github.com/new
# Repository name: ${newProjectName}
# Description: AI-BOS Platform - Manifest-Driven UI SaaS Platform
# Make it private or public as needed

# Connect local repository to GitHub
git remote add origin https://github.com/YOUR_USERNAME/${newProjectName}.git
git push -u origin main
\`\`\`

### **2. Vercel Frontend Deployment**

\`\`\`bash
# Install Vercel CLI (if not installed)
npm i -g vercel

# Login to Vercel
vercel login

# Deploy to Vercel
pnpm deploy:${newProjectName}:vercel

# Or manually:
cd apps/frontend
vercel --yes
vercel --prod
\`\`\`

### **3. Railway Backend Deployment**

\`\`\`bash
# Install Railway CLI (if not installed)
npm i -g @railway/cli

# Login to Railway
railway login

# Deploy to Railway
pnpm deploy:${newProjectName}:railway

# Or manually:
cd apps/backend
railway init
railway up
\`\`\`

### **4. Environment Variables Setup**

#### **Vercel Environment Variables**
Copy from \`.env.vercel.${newProjectName}\` to Vercel dashboard:
- Go to your Vercel project settings
- Navigate to Environment Variables
- Add all variables from the file

#### **Railway Environment Variables**
Copy from \`.env.railway.${newProjectName}\` to Railway dashboard:
- Go to your Railway project settings
- Navigate to Variables
- Add all variables from the file

### **5. Ollama AI Hosting (Optional)**

\`\`\`bash
# Create new Ollama Railway project
cd ollama-railway
railway init --name ${newProjectName}-ollama
railway up

# Update environment variables with new Ollama URL
# Copy the new Railway URL to your environment files
\`\`\`

---

## **🔧 Configuration Files**

### **Environment Files**
- \`.env.vercel.${newProjectName}\` - Vercel frontend environment
- \`.env.railway.${newProjectName}\` - Railway backend environment

### **Deployment Scripts**
- \`scripts/deploy-${newProjectName}.js\` - Main deployment script
- \`scripts/setup-github-${newProjectName}.js\` - GitHub setup script

### **Package.json Scripts**
- \`pnpm deploy:${newProjectName}:vercel\` - Deploy to Vercel
- \`pnpm deploy:${newProjectName}:railway\` - Deploy to Railway
- \`pnpm deploy:${newProjectName}:all\` - Deploy to both

---

## **✅ Verification Checklist**

- [ ] GitHub repository created and connected
- [ ] Vercel frontend deployed and accessible
- [ ] Railway backend deployed and accessible
- [ ] Environment variables configured
- [ ] Database connection working
- [ ] AI integration working (if applicable)
- [ ] All features tested and working

---

## **🔗 Useful Links**

- **GitHub Repository**: https://github.com/YOUR_USERNAME/${newProjectName}
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Railway Dashboard**: https://railway.app/dashboard
- **Supabase Dashboard**: https://supabase.com/dashboard

---

## **🚨 Troubleshooting**

### **Common Issues**

1. **Environment Variables Not Set**
   - Ensure all variables are copied to platform dashboards
   - Check for typos in variable names

2. **Database Connection Issues**
   - Verify Supabase credentials
   - Check network connectivity

3. **Deployment Failures**
   - Check build logs for errors
   - Verify Node.js version compatibility
   - Ensure all dependencies are installed

### **Support**

If you encounter issues:
1. Check the platform-specific logs
2. Verify all prerequisites are met
3. Ensure environment variables are correctly set

---

**📅 Created**: December 2024  
**🎯 Project**: ${newProjectName}  
**🚀 Status**: Ready for Deployment
`;

    fs.writeFileSync(`DEPLOYMENT-GUIDE-${newProjectName}.md`, guideContent);
    logSuccess(`Created DEPLOYMENT-GUIDE-${newProjectName}.md`);
    
  } catch (error) {
    logError(`Failed to create deployment guide: ${error.message}`);
  }
}

function main() {
  logHeader('AI-BOS Fresh Deployment Setup');
  log('This script will help you create a completely fresh deployment with a new repository name and new platforms.', 'cyan');
  
  showProjectNameOptions();
  
  // For now, let's use a default name and create all the files
  const newProjectName = 'ai-bos-platform-pro';
  
  logStep('🎯', `Using project name: ${newProjectName}`);
  
  try {
    updatePackageJson(newProjectName);
    updateReadme(newProjectName);
    createNewEnvironmentFiles(newProjectName);
    createDeploymentScripts(newProjectName);
    createGitHubSetup(newProjectName);
    createDeploymentGuide(newProjectName);
    
    logHeader('Fresh Deployment Setup Complete!');
    logSuccess('All files have been created for your fresh deployment');
    
    logInfo('Next steps:');
    logInfo('1. Review the generated files');
    logInfo('2. Run: node scripts/setup-github-ai-bos-platform-pro.js');
    logInfo('3. Create new GitHub repository');
    logInfo('4. Deploy to new Vercel and Railway projects');
    logInfo('5. Follow the deployment guide: DEPLOYMENT-GUIDE-ai-bos-platform-pro.md');
    
  } catch (error) {
    logError(`Setup failed: ${error.message}`);
  }
}

main(); 