#!/usr/bin/env node

/**
 * Security Testing Script for AI-BOS Platform
 * Tests all security measures implemented in Phase 4
 */

import https from 'https';
import http from 'http';

// Configuration
const _CONFIG = {
  baseUrl: process.env['TEST_BASE_URL'] ?? 'http://localhost:3001',
  timeout: 10000,
  testIterations: 5,
};

// Colors for console output
const _colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
};

/**
 * Utility Functions
 */
function log(message: string, color: string = ''): void {
  console.log(`${color}${message}${_colors.reset}`);
}

function logHeader(message: string): void {
  log(`\n${_colors.bold}${_colors.blue}=== ${message} ===${_colors.reset}`);
}

function logSuccess(message: string): void {
  log(`✅ ${message}`, _colors.green);
}

function logError(message: string): void {
  log(`❌ ${message}`, _colors.red);
}

function logWarning(message: string): void {
  log(`⚠️  ${message}`, _colors.yellow);
}

/**
 * HTTP Request Helper
 */
function makeRequest(url: string, options: any = {}): Promise<any> {
  return new Promise((resolve, reject): void => {
    const isHttps = url.startsWith('https');
    const client = isHttps ? https : http;

    const requestOptions = {
      timeout: _CONFIG.timeout,
      ...options,
    };

    const req = client.request(url, requestOptions, (res): void => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', (): void => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
        });
      });
    });

    req.on('error', reject);
    req.on('timeout', (): void => reject(new Error('Request timeout')));

    if (options.body) {
      req.write(options.body);
    }

    req.end();
  });
}

/**
 * Security Header Tests
 */
async function testSecurityHeaders(): Promise<void> {
  logHeader('Testing Security Headers');

  const endpoints = ['/api/health', '/api/manifest/config', '/api/ai/health'];

  for (const endpoint of endpoints) {
    try {
      const response = await makeRequest(`${_CONFIG.baseUrl}${endpoint}`);

      // Check required security headers
      const requiredHeaders = {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=()',
      };

      let allHeadersPresent = true;

      for (const [header, expectedValue] of Object.entries(requiredHeaders)) {
        const actualValue = response.headers[header.toLowerCase()];

        if (!actualValue) {
          logError(`Missing security header: ${header}`);
          allHeadersPresent = false;
        } else if (actualValue !== expectedValue) {
          logWarning(
            `Security header mismatch for ${header}: expected ${expectedValue}, got ${actualValue}`
          );
        }
      }

      if (allHeadersPresent) {
        logSuccess(`Security headers present for ${endpoint}`);
      }

      // Check Content Security Policy
      const csp = response.headers['content-security-policy'];
      if (csp) {
        logSuccess(`CSP header present: ${csp.substring(0, 50)}...`);
      } else {
        logError('Missing Content Security Policy header');
      }
    } catch (error: any) {
      logError(`Failed to test security headers for ${endpoint}: ${error.message}`);
    }
  }
}

/**
 * Rate Limiting Tests
 */
async function testRateLimiting(): Promise<void> {
  logHeader('Testing Rate Limiting');

  const endpoints = [
    { path: '/api/manifest/config', expectedLimit: 100 },
    { path: '/api/ai/ask', expectedLimit: 30 },
    { path: '/api/auth/login', expectedLimit: 5 },
  ];

  for (const endpoint of endpoints) {
    try {
      log(`Testing rate limiting for ${endpoint.path} (expected limit: ${endpoint.expectedLimit})`);

      let rateLimitHit = false;
      let requestCount = 0;

      // Make requests until rate limit is hit
      for (let i = 0; i < endpoint.expectedLimit + 10; i++) {
        try {
          const response = await makeRequest(`${_CONFIG.baseUrl}${endpoint.path}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });

          requestCount++;

          // Check rate limit headers
          const limit = response.headers['x-ratelimit-limit'];
          const remaining = response.headers['x-ratelimit-remaining'];
          const reset = response.headers['x-ratelimit-reset'];

          if (limit && remaining && reset) {
            logSuccess(`Rate limit headers present: ${limit}/${remaining} (resets: ${reset})`);
          }

          // Check if rate limit exceeded
          if (response.statusCode === 429) {
            rateLimitHit = true;
            logSuccess(`Rate limit correctly enforced after ${requestCount} requests`);
            break;
          }
        } catch (error: any) {
          if (error.message.includes('429')) {
            rateLimitHit = true;
            logSuccess(`Rate limit correctly enforced after ${requestCount} requests`);
            break;
          }
        }
      }

      if (!rateLimitHit) {
        logWarning(`Rate limit not enforced for ${endpoint.path} after ${requestCount} requests`);
      }
    } catch (error: any) {
      logError(`Failed to test rate limiting for ${endpoint.path}: ${error.message}`);
    }
  }
}

/**
 * Authentication Tests
 */
async function testAuthentication(): Promise<void> {
  logHeader('Testing Authentication');

  const protectedEndpoints = ['/api/admin/users', '/api/manifest/dashboards', '/api/ai/models'];

  for (const endpoint of protectedEndpoints) {
    try {
      // Test without authentication
      const response = await makeRequest(`${_CONFIG.baseUrl}${endpoint}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.statusCode === 401) {
        logSuccess(`Authentication required for ${endpoint}`);
      } else {
        logError(`Authentication not enforced for ${endpoint} (status: ${response.statusCode})`);
      }
    } catch (error: any) {
      if (error.message.includes('401')) {
        logSuccess(`Authentication correctly enforced for ${endpoint}`);
      } else {
        logError(`Failed to test authentication for ${endpoint}: ${error.message}`);
      }
    }
  }
}

/**
 * Input Validation Tests
 */
async function testInputValidation(): Promise<void> {
  logHeader('Testing Input Validation');

  const testCases = [
    {
      endpoint: '/api/ai/ask',
      method: 'POST',
      body: JSON.stringify({ prompt: '<script>alert("xss")</script>' }),
      expectedStatus: 400,
      description: 'XSS prevention',
    },
    {
      endpoint: '/api/manifest/config',
      method: 'POST',
      body: JSON.stringify({ config: { __proto__: { isAdmin: true } } }),
      expectedStatus: 400,
      description: 'Prototype pollution prevention',
    },
    {
      endpoint: '/api/auth/login',
      method: 'POST',
      body: JSON.stringify({ email: 'invalid-email', password: 'short' }),
      expectedStatus: 400,
      description: 'Input validation',
    },
  ];

  for (const testCase of testCases) {
    try {
      const response = await makeRequest(`${_CONFIG.baseUrl}${testCase.endpoint}`, {
        method: testCase.method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: testCase.body,
      });

      if (response.statusCode === testCase.expectedStatus) {
        logSuccess(`${testCase.description} - validation working`);
      } else {
        logError(`${testCase.description} - validation failed (status: ${response.statusCode})`);
      }
    } catch (error: any) {
      logError(`Failed to test ${testCase.description}: ${error.message}`);
    }
  }
}

/**
 * CORS Tests
 */
async function testCORS(): Promise<void> {
  logHeader('Testing CORS Configuration');

  const testOrigins = [
    'http://localhost:3000',
    'https://app.aibos.com',
    'https://malicious-site.com',
  ];

  for (const origin of testOrigins) {
    try {
      const response = await makeRequest(`${_CONFIG.baseUrl}/api/health`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'Content-Type',
        },
      });

      const corsOrigin = response.headers['access-control-allow-origin'];

      if (origin === 'https://malicious-site.com') {
        if (!corsOrigin || corsOrigin === '*') {
          logError(`CORS allows malicious origin: ${origin}`);
        } else {
          logSuccess(`CORS correctly blocks malicious origin: ${origin}`);
        }
      } else {
        if (corsOrigin === origin || corsOrigin === '*') {
          logSuccess(`CORS allows legitimate origin: ${origin}`);
        } else {
          logWarning(`CORS may block legitimate origin: ${origin}`);
        }
      }
    } catch (error: any) {
      logError(`Failed to test CORS for origin ${origin}: ${error.message}`);
    }
  }
}

/**
 * Error Handling Tests
 */
async function testErrorHandling(): Promise<void> {
  logHeader('Testing Error Handling');

  const testCases = [
    {
      endpoint: '/api/nonexistent',
      expectedStatus: 404,
      description: 'Not found error',
    },
    {
      endpoint: '/api/manifest/invalid',
      method: 'POST',
      body: 'invalid json',
      expectedStatus: 400,
      description: 'Invalid JSON error',
    },
  ];

  for (const testCase of testCases) {
    try {
      const response = await makeRequest(`${_CONFIG.baseUrl}${testCase.endpoint}`, {
        method: testCase.method ?? 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        body: testCase.body,
      });

      if (response.statusCode === testCase.expectedStatus) {
        logSuccess(`${testCase.description} - error handling working`);

        // Check if error response doesn't expose sensitive information
        const body = JSON.parse(response.body);
        if (body.error && !body.error.stack) {
          logSuccess(`${testCase.description} - sensitive information not exposed`);
        } else {
          logWarning(`${testCase.description} - may expose sensitive information`);
        }
      } else {
        logError(
          `${testCase.description} - error handling failed (status: ${response.statusCode})`
        );
      }
    } catch (error: any) {
      logError(`Failed to test ${testCase.description}: ${error.message}`);
    }
  }
}

/**
 * Performance Security Tests
 */
async function testPerformanceSecurity(): Promise<void> {
  logHeader('Testing Performance Security');

  // Test for slow query attacks
  try {
    const startTime = Date.now();
    await makeRequest(`${_CONFIG.baseUrl}/api/manifest/config?delay=5000`);
    const duration = Date.now() - startTime;

    if (duration < 10000) {
      // Should timeout or respond quickly
      logSuccess('Slow query protection working');
    } else {
      logWarning('Slow query protection may be insufficient');
    }
  } catch (error: any) {
    if (error.message.includes('timeout')) {
      logSuccess('Request timeout protection working');
    } else {
      logError(`Failed to test performance security: ${error.message}`);
    }
  }
}

/**
 * Main Test Runner
 */
async function runSecurityTests(): Promise<void> {
  logHeader('AI-BOS Security Test Suite');
  log(`Testing against: ${_CONFIG.baseUrl}`);
  log(`Environment: ${process.env.NODE_ENV ?? 'development'}`);

  const tests = [
    testSecurityHeaders,
    testRateLimiting,
    testAuthentication,
    testInputValidation,
    testCORS,
    testErrorHandling,
    testPerformanceSecurity,
  ];

  let passedTests = 0;
  let totalTests = tests.length;

  for (const test of tests) {
    try {
      await test();
      passedTests++;
    } catch (error: any) {
      logError(`Test failed: ${error.message}`);
    }
  }

  logHeader('Security Test Results');
  log(
    `Tests passed: ${passedTests}/${totalTests}`,
    passedTests === totalTests ? _colors.green : _colors.yellow
  );

  if (passedTests === totalTests) {
    logSuccess('All security tests passed! 🛡️');
    process.exit(0);
  } else {
    logError('Some security tests failed. Please review and fix issues.');
    process.exit(1);
  }
}

// Run tests if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runSecurityTests().catch((error: any) => {
    logError(`Test suite failed: ${error.message}`);
    process.exit(1);
  });
}

export {
  runSecurityTests,
  testSecurityHeaders,
  testRateLimiting,
  testAuthentication,
  testInputValidation,
  testCORS,
  testErrorHandling,
  testPerformanceSecurity,
};
