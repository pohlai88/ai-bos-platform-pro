import http from 'http';

// Test configuration
const TEST_ENDPOINTS = [
    { path: '/api/hello', name: 'Hello Endpoint' },
    { path: '/api/health', name: 'Health Check' },
    { path: '/api/health/metrics', name: 'Health Metrics' },
    { path: '/api/ai/health', name: 'AI Health' },
    { path: '/api/ai/models', name: 'AI Models' },
    { path: '/api/ai-database', name: 'AI Database' },
    { path: '/api/documents', name: 'Documents' },
    { path: '/api/lifecycle', name: 'Lifecycle' },
    { path: '/api/lineage', name: 'Lineage' },
    { path: '/api/manifest/config', name: 'Manifest Config' },
    { path: '/api/manifest/health', name: 'Manifest Health' },
    { path: '/api/manifest/permissions', name: 'Manifest Permissions' }
];

// Mock JWT token for testing
const MOCK_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJyb2xlcyI6WyJhZG1pbiJdLCJwZXJtaXNzaW9ucyI6WyJyZWFkIiwid3JpdGUiLCJhZG1pbiJdLCJpYXQiOjE2MzQ1Njc4NzQsImV4cCI6MTYzNDU3MTQ3NH0.invalid_signature';

function makeRequest(url, method = 'GET', headers = {}) {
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

        req.end();
    });
}

async function testEndpoint(endpoint) {
    const results = {
        name: endpoint.name,
        path: endpoint.path,
        tests: {}
    };

    console.log(`\n🔍 Testing: ${endpoint.name}`);
    console.log(`   Path: ${endpoint.path}`);

    try {
        // Test 1: Without authentication
        console.log('   Test 1: Without authentication...');
        try {
            const response1 = await makeRequest(endpoint.path);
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

        // Test 2: With authentication
        console.log('   Test 2: With authentication...');
        try {
            const response2 = await makeRequest(endpoint.path, 'GET', {
                'Authorization': `Bearer ${MOCK_TOKEN}`
            });
            results.tests.auth_success = {
                status: response2.status,
                passed: response2.status === 200,
                message: response2.status === 200 ? 'Authenticated request successful' : 'Authenticated request failed'
            };
            console.log(`   Status: ${response2.status} - ${results.tests.auth_success.message}`);

            // Test 3: CORS headers
            console.log('   Test 3: CORS headers...');
            const corsHeaders = response2.headers['access-control-allow-origin'];
            results.tests.cors = {
                present: !!corsHeaders,
                passed: !!corsHeaders,
                message: corsHeaders ? 'CORS headers present' : 'CORS headers missing'
            };
            console.log(`   ${results.tests.cors.message}`);

            // Test 4: Rate limiting headers
            console.log('   Test 4: Rate limiting headers...');
            const rateLimitHeaders = response2.headers['x-ratelimit-limit'];
            results.tests.rate_limit = {
                present: !!rateLimitHeaders,
                passed: !!rateLimitHeaders,
                message: rateLimitHeaders ? 'Rate limiting headers present' : 'Rate limiting headers missing'
            };
            console.log(`   ${results.tests.rate_limit.message}`);

            // Test 5: Response format
            console.log('   Test 5: Response format...');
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

async function runComprehensiveTests() {
    console.log('🚀 Starting Comprehensive API Tests...');
    console.log('=====================================');
    console.log('Testing all enhanced API endpoints with middleware patterns');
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
    console.log('📊 TEST SUMMARY');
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
    console.log('🏁 Comprehensive API Tests Complete!');

    if (passedTests === totalTests) {
        console.log('🎉 All tests passed! API middleware patterns are working correctly.');
    } else {
        console.log('⚠️  Some tests failed. Check the detailed results above.');
    }
}

// Run the comprehensive tests
runComprehensiveTests().catch(console.error);
