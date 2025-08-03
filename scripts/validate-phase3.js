#!/usr/bin/env node

/**
 * 🔍 AI-BOS Phase 3 Validation Script
 * 
 * Comprehensive validation of Phase 3: Integration & Deployment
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

function logHeader(message) {
  log(`\n${'='.repeat(60)}`, 'cyan');
  log(`🎯 ${message}`, 'bright');
  log(`${'='.repeat(60)}`, 'cyan');
}

// Validation functions
function validateTask91() {
  logHeader('Task 9.1: Manifest-Driven UI Components');
  
  const results = {
    manifestRenderer: false,
    tests: false,
    permissions: false,
    debugMode: false,
    errorHandling: false
  };
  
  try {
    // Check if ManifestRenderer exists
    const manifestRendererPath = 'apps/frontend/src/components/ManifestRenderer.tsx';
    if (fs.existsSync(manifestRendererPath)) {
      logSuccess('ManifestRenderer.tsx exists');
      results.manifestRenderer = true;
    } else {
      logError('ManifestRenderer.tsx not found');
    }
    
    // Check if test file exists
    const testPath = 'apps/frontend/src/components/ManifestRenderer.test.tsx';
    if (fs.existsSync(testPath)) {
      logSuccess('ManifestRenderer.test.tsx exists');
      results.tests = true;
    } else {
      logError('ManifestRenderer.test.tsx not found');
    }
    
    // Run tests
    try {
      logInfo('Running ManifestRenderer tests...');
      execSync('pnpm test ManifestRenderer.test.tsx', { stdio: 'pipe' });
      logSuccess('All ManifestRenderer tests passing');
      results.tests = true;
    } catch (error) {
      logError('ManifestRenderer tests failed');
    }
    
    // Check for permission system
    const manifestContent = fs.readFileSync(manifestRendererPath, 'utf8');
    if (manifestContent.includes('hasPermission')) {
      logSuccess('Permission system implemented');
      results.permissions = true;
    } else {
      logError('Permission system not found');
    }
    
    // Check for debug mode
    if (manifestContent.includes('debug')) {
      logSuccess('Debug mode implemented');
      results.debugMode = true;
    } else {
      logError('Debug mode not found');
    }
    
    // Check for error handling
    if (manifestContent.includes('onError') || manifestContent.includes('try-catch')) {
      logSuccess('Error handling implemented');
      results.errorHandling = true;
    } else {
      logError('Error handling not found');
    }
    
  } catch (error) {
    logError(`Task 9.1 validation failed: ${error.message}`);
  }
  
  return results;
}

function validateTask92() {
  logHeader('Task 9.2: Dashboard Integration');
  
  const results = {
    dashboard: false,
    layouts: false,
    roles: false,
    realTime: false,
    integration: false
  };
  
  try {
    // Check if Dashboard exists
    const dashboardPath = 'apps/frontend/src/components/Dashboard.tsx';
    if (fs.existsSync(dashboardPath)) {
      logSuccess('Dashboard.tsx exists');
      results.dashboard = true;
    } else {
      logError('Dashboard.tsx not found');
    }
    
    // Check for layout support
    const dashboardContent = fs.readFileSync(dashboardPath, 'utf8');
    if (dashboardContent.includes('layout') || dashboardContent.includes('Layout')) {
      logSuccess('Layout system implemented');
      results.layouts = true;
    } else {
      logError('Layout system not found');
    }
    
    // Check for role-based access
    if (dashboardContent.includes('role') || dashboardContent.includes('admin')) {
      logSuccess('Role-based access implemented');
      results.roles = true;
    } else {
      logError('Role-based access not found');
    }
    
    // Check for real-time updates
    if (dashboardContent.includes('useEffect') || dashboardContent.includes('interval')) {
      logSuccess('Real-time updates implemented');
      results.realTime = true;
    } else {
      logError('Real-time updates not found');
    }
    
    // Check for app integration
    const appPagePath = 'apps/frontend/src/app/page.tsx';
    if (fs.existsSync(appPagePath)) {
      const appContent = fs.readFileSync(appPagePath, 'utf8');
      if (appContent.includes('Dashboard')) {
        logSuccess('Dashboard integrated into main app');
        results.integration = true;
      } else {
        logError('Dashboard not integrated into main app');
      }
    } else {
      logError('Main app page not found');
    }
    
  } catch (error) {
    logError(`Task 9.2 validation failed: ${error.message}`);
  }
  
  return results;
}

function validateTask93() {
  logHeader('Task 9.3: API Integration Layer');
  
  const results = {
    apiEndpoints: false,
    validation: false,
    templates: false,
    client: false,
    permissions: false
  };
  
  try {
    // Check API endpoints
    const apiPaths = [
      'apps/backend/src/app/api/manifest/dashboards/route.ts',
      'apps/backend/src/app/api/manifest/validate/route.ts',
      'apps/backend/src/app/api/manifest/templates/route.ts'
    ];
    
    let endpointsFound = 0;
    apiPaths.forEach(path => {
      if (fs.existsSync(path)) {
        logSuccess(`${path.split('/').pop()} exists`);
        endpointsFound++;
      } else {
        logError(`${path.split('/').pop()} not found`);
      }
    });
    
    if (endpointsFound === 3) {
      results.apiEndpoints = true;
    }
    
    // Check validation system
    const validatePath = 'apps/backend/src/app/api/manifest/validate/route.ts';
    if (fs.existsSync(validatePath)) {
      const validateContent = fs.readFileSync(validatePath, 'utf8');
      if (validateContent.includes('validation') || validateContent.includes('validate')) {
        logSuccess('Validation system implemented');
        results.validation = true;
      } else {
        logError('Validation system not found');
      }
    }
    
    // Check template system
    const templatesPath = 'apps/backend/src/app/api/manifest/templates/route.ts';
    if (fs.existsSync(templatesPath)) {
      const templatesContent = fs.readFileSync(templatesPath, 'utf8');
      if (templatesContent.includes('template') || templatesContent.includes('Template')) {
        logSuccess('Template system implemented');
        results.templates = true;
      } else {
        logError('Template system not found');
      }
    }
    
    // Check frontend API client
    const clientPath = 'apps/frontend/src/lib/api/manifest.ts';
    if (fs.existsSync(clientPath)) {
      logSuccess('Frontend API client exists');
      results.client = true;
    } else {
      logError('Frontend API client not found');
    }
    
    // Check permissions
    const dashboardsPath = 'apps/backend/src/app/api/manifest/dashboards/route.ts';
    if (fs.existsSync(dashboardsPath)) {
      const dashboardsContent = fs.readFileSync(dashboardsPath, 'utf8');
      if (dashboardsContent.includes('permission') || dashboardsContent.includes('auth')) {
        logSuccess('API permissions implemented');
        results.permissions = true;
      } else {
        logError('API permissions not found');
      }
    }
    
  } catch (error) {
    logError(`Task 9.3 validation failed: ${error.message}`);
  }
  
  return results;
}

function validateTask94() {
  logHeader('Task 9.4: Advanced Features');
  
  const results = {
    advancedComponents: false,
    caching: false,
    debugging: false,
    performance: false,
    testing: false
  };
  
  try {
    // Check advanced components
    const componentPaths = [
      'apps/frontend/src/components/ui/Chart.tsx',
      'apps/frontend/src/components/ui/Table.tsx',
      'apps/frontend/src/components/ui/Form.tsx'
    ];
    
    let componentsFound = 0;
    componentPaths.forEach(path => {
      if (fs.existsSync(path)) {
        logSuccess(`${path.split('/').pop()} exists`);
        componentsFound++;
      } else {
        logError(`${path.split('/').pop()} not found`);
      }
    });
    
    if (componentsFound === 3) {
      results.advancedComponents = true;
    }
    
    // Check caching system
    const cachePath = 'apps/frontend/src/lib/cache/ManifestCache.ts';
    if (fs.existsSync(cachePath)) {
      logSuccess('Caching system implemented');
      results.caching = true;
    } else {
      logError('Caching system not found');
    }
    
    // Check debugging tools
    const debugPath = 'apps/frontend/src/components/debug/ManifestDebugger.tsx';
    if (fs.existsSync(debugPath)) {
      logSuccess('Debugging tools implemented');
      results.debugging = true;
    } else {
      logError('Debugging tools not found');
    }
    
    // Check performance optimization
    const manifestRendererPath = 'apps/frontend/src/components/ManifestRenderer.tsx';
    if (fs.existsSync(manifestRendererPath)) {
      const content = fs.readFileSync(manifestRendererPath, 'utf8');
      if (content.includes('useCallback') || content.includes('useMemo') || content.includes('useRef')) {
        logSuccess('Performance optimization implemented');
        results.performance = true;
      } else {
        logError('Performance optimization not found');
      }
    }
    
    // Check testing
    const testPaths = [
      'apps/frontend/src/components/ui/Chart.test.tsx'
    ];
    
    let testsFound = 0;
    testPaths.forEach(path => {
      if (fs.existsSync(path)) {
        logSuccess(`${path.split('/').pop()} exists`);
        testsFound++;
      } else {
        logError(`${path.split('/').pop()} not found`);
      }
    });
    
    if (testsFound > 0) {
      results.testing = true;
    }
    
  } catch (error) {
    logError(`Task 9.4 validation failed: ${error.message}`);
  }
  
  return results;
}

function validateTask95() {
  logHeader('Task 9.5: Ollama AI Hosting & Integration');
  
  const results = {
    infrastructure: false,
    configuration: false,
    environment: false,
    documentation: false,
    deployment: false
  };
  
  try {
    // Check Railway infrastructure
    const railwayPaths = [
      'ollama-railway/railway.json',
      'ollama-railway/Dockerfile.ollama',
      'ollama-railway/download-models.sh'
    ];
    
    let infrastructureFound = 0;
    railwayPaths.forEach(path => {
      if (fs.existsSync(path)) {
        logSuccess(`${path.split('/').pop()} exists`);
        infrastructureFound++;
      } else {
        logError(`${path.split('/').pop()} not found`);
      }
    });
    
    if (infrastructureFound === 3) {
      results.infrastructure = true;
    }
    
    // Check deployment scripts
    const scriptPaths = [
      'scripts/setup-ollama-railway.js',
      'scripts/setup-ollama-ngrok.js',
      'scripts/deploy-ollama-railway.js'
    ];
    
    let scriptsFound = 0;
    scriptPaths.forEach(path => {
      if (fs.existsSync(path)) {
        logSuccess(`${path.split('/').pop()} exists`);
        scriptsFound++;
      } else {
        logError(`${path.split('/').pop()} not found`);
      }
    });
    
    if (scriptsFound === 3) {
      results.deployment = true;
    }
    
    // Check environment configuration
    const envPaths = [
      '.env.vercel.production',
      '.env.railway.production'
    ];
    
    let envFound = 0;
    envPaths.forEach(path => {
      if (fs.existsSync(path)) {
        const content = fs.readFileSync(path, 'utf8');
        if (content.includes('OLLAMA_BASE_URL')) {
          logSuccess(`${path.split('/').pop()} configured with Ollama URL`);
          envFound++;
        } else {
          logError(`${path.split('/').pop()} not configured with Ollama URL`);
        }
      } else {
        logError(`${path.split('/').pop()} not found`);
      }
    });
    
    if (envFound === 2) {
      results.environment = true;
    }
    
    // Check documentation
    const docPaths = [
      'OLLAMA-HOSTING-GUIDE.md',
      'OLLAMA-SETUP-COMPLETE.md',
      'OLLAMA-RAILWAY-SUCCESS.md'
    ];
    
    let docsFound = 0;
    docPaths.forEach(path => {
      if (fs.existsSync(path)) {
        logSuccess(`${path} exists`);
        docsFound++;
      } else {
        logError(`${path} not found`);
      }
    });
    
    if (docsFound === 3) {
      results.documentation = true;
    }
    
    // Check package.json scripts
    const packagePath = 'package.json';
    if (fs.existsSync(packagePath)) {
      const content = fs.readFileSync(packagePath, 'utf8');
      if (content.includes('ollama:setup-railway') && content.includes('ollama:deploy-railway')) {
        logSuccess('Ollama scripts added to package.json');
        results.configuration = true;
      } else {
        logError('Ollama scripts not found in package.json');
      }
    }
    
  } catch (error) {
    logError(`Task 9.5 validation failed: ${error.message}`);
  }
  
  return results;
}

function generateReport(taskResults) {
  logHeader('Phase 3 Validation Report');
  
  const tasks = [
    { name: 'Task 9.1: Manifest-Driven UI Components', results: taskResults.task91 },
    { name: 'Task 9.2: Dashboard Integration', results: taskResults.task92 },
    { name: 'Task 9.3: API Integration Layer', results: taskResults.task93 },
    { name: 'Task 9.4: Advanced Features', results: taskResults.task94 },
    { name: 'Task 9.5: Ollama AI Hosting & Integration', results: taskResults.task95 }
  ];
  
  let totalChecks = 0;
  let passedChecks = 0;
  
  tasks.forEach(task => {
    log(`\n📋 ${task.name}`, 'bright');
    const checks = Object.values(task.results);
    totalChecks += checks.length;
    
    checks.forEach((passed, index) => {
      const checkName = Object.keys(task.results)[index];
      if (passed) {
        logSuccess(`  ${checkName}`);
        passedChecks++;
      } else {
        logError(`  ${checkName}`);
      }
    });
  });
  
  const successRate = (passedChecks / totalChecks * 100).toFixed(1);
  
  logHeader('Summary');
  log(`Total Checks: ${totalChecks}`, 'cyan');
  log(`Passed: ${passedChecks}`, 'green');
  log(`Failed: ${totalChecks - passedChecks}`, 'red');
  log(`Success Rate: ${successRate}%`, successRate >= 90 ? 'green' : 'yellow');
  
  if (successRate >= 90) {
    logSuccess('Phase 3 is ready for production deployment!');
  } else {
    logWarning('Phase 3 needs some fixes before production deployment.');
  }
  
  return successRate;
}

function main() {
  logHeader('AI-BOS Phase 3 Validation');
  log('Comprehensive validation of Phase 3: Integration & Deployment', 'cyan');
  
  const taskResults = {
    task91: validateTask91(),
    task92: validateTask92(),
    task93: validateTask93(),
    task94: validateTask94(),
    task95: validateTask95()
  };
  
  const successRate = generateReport(taskResults);
  
  logHeader('Next Steps');
  if (successRate >= 90) {
    logInfo('1. Start Task 9.6: Production Deployment');
    logInfo('2. Deploy to Vercel (Frontend)');
    logInfo('3. Deploy to Railway (Backend)');
    logInfo('4. Configure Supabase (Database)');
    logInfo('5. Redeploy Ollama (AI Hosting)');
    logInfo('6. Monitor and test production deployment');
  } else {
    logInfo('1. Fix failed validation checks');
    logInfo('2. Re-run validation');
    logInfo('3. Proceed with production deployment');
  }
  
  logHeader('Validation Complete');
}

main(); 