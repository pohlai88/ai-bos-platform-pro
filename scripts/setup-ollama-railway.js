#!/usr/bin/env node

/**
 * 🤖 AI-BOS Ollama Railway Setup
 * 
 * Sets up Ollama hosting on Railway for production deployment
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

function createOllamaRailwayConfig() {
  logStep('🚀', 'Setting up Ollama on Railway');
  
  // Create Railway configuration for Ollama
  const railwayConfig = {
    "$schema": "https://railway.app/railway.schema.json",
    "build": {
      "builder": "DOCKERFILE",
      "dockerfilePath": "Dockerfile.ollama"
    },
    "deploy": {
      "startCommand": "ollama serve",
      "healthcheckPath": "/api/tags",
      "healthcheckTimeout": 300,
      "restartPolicyType": "ON_FAILURE",
      "restartPolicyMaxRetries": 3
    },
    "environments": {
      "production": {
        "variables": {
          "OLLAMA_HOST": "0.0.0.0",
          "OLLAMA_ORIGINS": "*",
          "OLLAMA_MODELS": "llama2,codellama,mistral"
        }
      }
    }
  };
  
  // Create Dockerfile for Ollama
  const dockerfile = `# Ollama Dockerfile for Railway
FROM ollama/ollama:latest

# Set environment variables
ENV OLLAMA_HOST=0.0.0.0
ENV OLLAMA_ORIGINS=*

# Expose port
EXPOSE 11434

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \\
  CMD curl -f http://localhost:11434/api/tags || exit 1

# Start Ollama
CMD ["ollama", "serve"]
`;
  
  // Create model download script
  const downloadScript = `#!/bin/bash
# Download models for Ollama

echo "Downloading Ollama models..."

# Download llama2
ollama pull llama2

# Download codellama (if needed)
ollama pull codellama

# Download mistral (if needed)
ollama pull mistral

echo "Models downloaded successfully!"
`;
  
  try {
    // Create ollama directory
    const ollamaDir = 'ollama-railway';
    if (!fs.existsSync(ollamaDir)) {
      fs.mkdirSync(ollamaDir);
    }
    
    // Write Railway configuration
    fs.writeFileSync(
      path.join(ollamaDir, 'railway.json'),
      JSON.stringify(railwayConfig, null, 2)
    );
    
    // Write Dockerfile
    fs.writeFileSync(
      path.join(ollamaDir, 'Dockerfile.ollama'),
      dockerfile
    );
    
    // Write download script
    fs.writeFileSync(
      path.join(ollamaDir, 'download-models.sh'),
      downloadScript
    );
    
    // Make download script executable
    fs.chmodSync(path.join(ollamaDir, 'download-models.sh'), '755');
    
    logSuccess('Ollama Railway configuration created!');
    logInfo(`Files created in: ${ollamaDir}/`);
    
    return true;
  } catch (error) {
    logError(`Failed to create Ollama configuration: ${error.message}`);
    return false;
  }
}

function showDeploymentSteps() {
  logStep('📋', 'Railway Ollama Deployment Steps');
  
  logInfo('1. Create new Railway project for Ollama:');
  log('   • Go to railway.app', 'blue');
  log('   • Create new project', 'blue');
  log('   • Name it "ai-bos-ollama"', 'blue');
  
  logInfo('2. Deploy Ollama to Railway:');
  log('   • Connect your GitHub repository', 'blue');
  log('   • Set the root directory to "ollama-railway"', 'blue');
  log('   • Railway will automatically detect the Dockerfile', 'blue');
  
  logInfo('3. Configure environment variables:');
  log('   • OLLAMA_HOST=0.0.0.0', 'blue');
  log('   • OLLAMA_ORIGINS=*', 'blue');
  log('   • OLLAMA_MODELS=llama2,codellama,mistral', 'blue');
  
  logInfo('4. Deploy and get the URL:');
  log('   • Railway will provide a URL like: https://ai-bos-ollama-production.up.railway.app', 'blue');
  log('   • Use this URL in your environment variables', 'blue');
  
  logInfo('5. Update your environment variables:');
  log('   • NEXT_PUBLIC_OLLAMA_BASE_URL=https://your-ollama-railway-url', 'blue');
  log('   • OLLAMA_BASE_URL=https://your-ollama-railway-url', 'blue');
}

function showAlternativeOptions() {
  logStep('🔄', 'Alternative Hosting Options');
  
  logInfo('Option 2: DigitalOcean Droplet');
  log('   • Create a $6/month droplet', 'blue');
  log('   • Install Ollama on Ubuntu', 'blue');
  log('   • Configure firewall and domain', 'blue');
  
  logInfo('Option 3: AWS EC2');
  log('   • Launch t3.medium instance', 'blue');
  log('   • Install Ollama on Linux', 'blue');
  log('   • Configure security groups', 'blue');
  
  logInfo('Option 4: Google Cloud Run');
  log('   • Use containerized Ollama', 'blue');
  log('   • Pay per request', 'blue');
  log('   • Auto-scaling', 'blue');
  
  logInfo('Option 5: Local with Port Forwarding');
  log('   • Keep Ollama on your local machine', 'blue');
  log('   • Use ngrok or similar for tunneling', 'blue');
  log('   • Good for development/testing', 'blue');
}

function main() {
  log('🤖 AI-BOS Ollama Hosting Setup', 'bright');
  log('==============================\n', 'bright');
  
  const success = createOllamaRailwayConfig();
  
  if (success) {
    showDeploymentSteps();
    showAlternativeOptions();
    
    logStep('🎯', 'Recommendation');
    logInfo('Railway is recommended because:');
    log('   • Easy deployment', 'blue');
    log('   • Automatic scaling', 'blue');
    log('   • Built-in monitoring', 'blue');
    log('   • Cost-effective', 'blue');
    log('   • Integrates well with your existing Railway backend', 'blue');
  }
}

main(); 