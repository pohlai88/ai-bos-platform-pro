import http from 'http';

// Test configuration for Task 3.1
const TEST_ENDPOINTS = [
    { path: '/api/hello', name: 'Hello Endpoint', method: 'GET' },
    { path: '/api/health', name: 'Health Check', method: 'GET' },
    { path: '/api/health/metrics', name: 'Health Metrics', method: 'GET' },
    { path: '/api/ai/health', name: 'AI Health', method: 'GET' },
    { path: '/api/ai/models', name: 'AI Models', method: 'GET' },
    { path: '/api/ai-database', name: 'AI Database', method: 'GET' },
    { path: '/api/documents', name: 'Documents', method: 'GET' },
    { path: '/api/lifecycle', name: 'Lifecycle', method: 'GET' },
    { path: '/api/lineage', name: 'Lineage', method: 'GET' },
    { path: '/api/manifest/config', name: 'Manifest Config', method: 'GET' },
    { path: '/api/manifest/health', name: 'Manifest Health', method: 'GET' },
    { path: '/api/manifest/permissions', name: 'Manifest Permissions', method: 'GET' }
];

// Mock JWT token for testing
const MOCK_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJyb2xlcyI6WyJhZG1pbiJdLCJwZXJtaXNzaW9ucyI6WyJyZWFkIiwid3JpdGUiLCJhZG1pbiJdLCJpYXQiOjE2MzQ1Njc4NzQsImV4cCI6MTYzNDU3MTQ3NH0.invalid_signature';

function makeRequest(url, method = 'GET', headers = {}, body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: url,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    resolve({
                        status: res.statusCode,
                        headers: res.headers,
                        data: jsonData
                    });
                } catch (e) {
                    resolve({
                        status: res.statusCode,
                        headers: res.headers,
                        data: data
                    });
                }
            });
        });

        req.on('error', (err) => {
            reject(err);
        });

        if (body) {
            req.write(JSON.stringify(body));
        }

        req.end();
    });
}

async function testEndpoint(endpoint) {
    const results = {
        name: endpoint.name,
        path: endpoint.path,
        method: endpoint.method,
        tests: {}
    };

    console.log(`\n🔍 Testing: ${endpoint.name}`);
    console.log(`   Path: ${endpoint.path} (${endpoint.method})`);

    try {
        // Test 1: Without authentication (should fail with 401)
        console.log('   Test 1: Without authentication...');
        try {
            const response1 = await makeRequest(endpoint.path, endpoint.method);
            results.tests.auth_required = {
                status: response1.status,
                passed: response1.status === 401,
                message: response1.status === 401 ? 'Authentication required' : 'Authentication not enforced'
            };
            console.log(`   Status: ${response1.status} - ${results.tests.auth_required.message}`);
        } catch (error) {
            results.tests.auth_required = {
                status: 'ERROR',
                passed: false,
                message: `Connection error: ${error.message}`
            };
            console.log(`   Error: ${error.message}`);
        }

        // Test 2: With authentication (should succeed with 200)
        console.log('   Test 2: With authentication...');
        try {
            const response2 = await makeRequest(endpoint.path, endpoint.method, {
                'Authorization': `Bearer ${MOCK_TOKEN}`
            });
            results.tests.auth_success = {
                status: response2.status,
                passed: response2.status === 200,
                message: response2.status === 200 ? 'Authenticated request successful' : 'Authenticated request failed'
            };
            console.log(`   Status: ${response2.status} - ${results.tests.auth_success.message}`);

            // Test 3: Error handling validation
            console.log('   Test 3: Error handling validation...');
            const hasErrorHandling = response2.data &&
                response2.data.status &&
                response2.data.timestamp;
            results.tests.error_handling = {
                hasStatus: !!response2.data?.status,
                hasTimestamp: !!response2.data?.timestamp,
                passed: hasErrorHandling,
                message: hasErrorHandling ? 'Proper error handling structure' : 'Missing error handling structure'
            };
            console.log(`   ${results.tests.error_handling.message}`);

            // Test 4: CORS headers
            console.log('   Test 4: CORS headers...');
            const corsHeaders = response2.headers['access-control-allow-origin'];
            results.tests.cors = {
                present: !!corsHeaders,
                passed: !!corsHeaders,
                message: corsHeaders ? 'CORS headers present' : 'CORS headers missing'
            };
            console.log(`   ${results.tests.cors.message}`);

            // Test 5: Rate limiting headers
            console.log('   Test 5: Rate limiting headers...');
            const rateLimitHeaders = response2.headers['x-ratelimit-limit'];
            results.tests.rate_limit = {
                present: !!rateLimitHeaders,
                passed: !!rateLimitHeaders,
                message: rateLimitHeaders ? 'Rate limiting headers present' : 'Rate limiting headers missing'
            };
            console.log(`   ${results.tests.rate_limit.message}`);

            // Test 6: Response format validation
            console.log('   Test 6: Response format validation...');
            const hasStatus = response2.data && response2.data.status;
            const hasData = response2.data && response2.data.data;
            const hasTimestamp = response2.data && response2.data.timestamp;
            results.tests.response_format = {
                hasStatus,
                hasData,
                hasTimestamp,
                passed: hasStatus && hasData && hasTimestamp,
                message: hasStatus && hasData && hasTimestamp ? 'Standard response format' : 'Non-standard response format'
            };
            console.log(`   ${results.tests.response_format.message}`);

            // Test 7: Health endpoint specific tests
            if (endpoint.path === '/api/health') {
                console.log('   Test 7: Health endpoint specific validation...');
                const hasUptime = response2.data?.data?.uptime !== undefined;
                const hasMemory = response2.data?.data?.memory !== undefined;
                const hasManifestor = response2.data?.data?.manifestor !== undefined;

                results.tests.health_specific = {
                    hasUptime,
                    hasMemory,
                    hasManifestor,
                    passed: hasUptime && hasMemory && hasManifestor,
                    message: hasUptime && hasMemory && hasManifestor ? 'Health endpoint properly configured' : 'Health endpoint missing required fields'
                };
                console.log(`   ${results.tests.health_specific.message}`);
            }

        } catch (error) {
            results.tests.auth_success = {
                status: 'ERROR',
                passed: false,
                message: `Connection error: ${error.message}`
            };
            console.log(`   Error: ${error.message}`);
        }

    } catch (error) {
        console.log(`   ❌ Unexpected error: ${error.message}`);
    }

    return results;
}

async function runTask31Tests() {
    console.log('🚀 Starting Task 3.1 API Tests...');
    console.log('=====================================');
    console.log('Testing API endpoints with enhanced error handling and validation');
    console.log('=====================================');

    const allResults = [];
    let passedTests = 0;
    let totalTests = 0;

    for (const endpoint of TEST_ENDPOINTS) {
        const result = await testEndpoint(endpoint);
        allResults.push(result);

        // Count passed tests
        Object.values(result.tests).forEach(test => {
            totalTests++;
            if (test.passed) passedTests++;
        });
    }

    // Summary
    console.log('\n=====================================');
    console.log('📊 TASK 3.1 TEST SUMMARY');
    console.log('=====================================');
    console.log(`Total Endpoints Tested: ${allResults.length}`);
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed Tests: ${passedTests}`);
    console.log(`Failed Tests: ${totalTests - passedTests}`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

    // Detailed results
    console.log('\n📋 DETAILED RESULTS');
    console.log('=====================================');

    allResults.forEach(result => {
        console.log(`\n${result.name} (${result.path}):`);
        Object.entries(result.tests).forEach(([testName, test]) => {
            const status = test.passed ? '✅' : '❌';
            console.log(`  ${status} ${testName}: ${test.message}`);
        });
    });

    console.log('\n=====================================');
    console.log('🏁 Task 3.1 Tests Complete!');

    if (passedTests === totalTests) {
        console.log('🎉 All Task 3.1 tests passed! API endpoints are properly configured with error handling and validation.');
    } else {
        console.log('⚠️  Some Task 3.1 tests failed. Check the detailed results above.');
    }

    // Task 3.1 specific validation
    console.log('\n🎯 TASK 3.1 VALIDATION CHECKLIST:');
    console.log('=====================================');

    const healthEndpoint = allResults.find(r => r.path === '/api/health');
    if (healthEndpoint) {
        const healthTests = healthEndpoint.tests;
        console.log(`✅ Health endpoint error handling: ${healthTests.error_handling?.passed ? 'PASS' : 'FAIL'}`);
        console.log(`✅ Health endpoint manifestor integration: ${healthTests.health_specific?.passed ? 'PASS' : 'FAIL'}`);
    }

    console.log(`✅ All endpoints authentication: ${allResults.every(r => r.tests.auth_required?.passed) ? 'PASS' : 'FAIL'}`);
    console.log(`✅ All endpoints CORS: ${allResults.every(r => r.tests.cors?.passed) ? 'PASS' : 'FAIL'}`);
    console.log(`✅ All endpoints rate limiting: ${allResults.every(r => r.tests.rate_limit?.passed) ? 'PASS' : 'FAIL'}`);
    console.log(`✅ All endpoints response format: ${allResults.every(r => r.tests.response_format?.passed) ? 'PASS' : 'FAIL'}`);
}

// Run the Task 3.1 tests
runTask31Tests().catch(console.error);
