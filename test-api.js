import http from 'http';

// Test configuration
const TEST_ENDPOINTS = [
    '/api/hello',
    '/api/health',
    '/api/health/metrics',
    '/api/ai/health',
    '/api/ai/models',
    '/api/ai-database',
    '/api/documents',
    '/api/lifecycle',
    '/api/lineage',
    '/api/manifest/config',
    '/api/manifest/health',
    '/api/manifest/permissions'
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

async function testEndpoint(endpoint, description) {
    console.log(`\n🔍 Testing: ${description}`);
    console.log(`   Endpoint: ${endpoint}`);
    
    try {
        // Test 1: Without authentication (should fail)
        console.log('   Test 1: Without authentication...');
        const response1 = await makeRequest(endpoint);
        console.log(`   Status: ${response1.status}`);
        
        if (response1.status === 401) {
            console.log('   ✅ Authentication required - PASS');
        } else {
            console.log('   ❌ Authentication not enforced - FAIL');
        }

        // Test 2: With authentication (should succeed)
        console.log('   Test 2: With authentication...');
        const response2 = await makeRequest(endpoint, 'GET', {
            'Authorization': `Bearer ${MOCK_TOKEN}`
        });
        console.log(`   Status: ${response2.status}`);
        
        if (response2.status === 200) {
            console.log('   ✅ Authenticated request successful - PASS');
        } else {
            console.log('   ❌ Authenticated request failed - FAIL');
        }

        // Test 3: Check CORS headers
        console.log('   Test 3: CORS headers...');
        const corsHeaders = response2.headers['access-control-allow-origin'];
        if (corsHeaders) {
            console.log('   ✅ CORS headers present - PASS');
        } else {
            console.log('   ❌ CORS headers missing - FAIL');
        }

        // Test 4: Check rate limiting headers
        console.log('   Test 4: Rate limiting headers...');
        const rateLimitHeaders = response2.headers['x-ratelimit-limit'];
        if (rateLimitHeaders) {
            console.log('   ✅ Rate limiting headers present - PASS');
        } else {
            console.log('   ❌ Rate limiting headers missing - FAIL');
        }

    } catch (error) {
        console.log(`   ❌ Error: ${error.message}`);
    }
}

async function runTests() {
    console.log('🚀 Starting API Tests...');
    console.log('=====================================');
    
    for (const endpoint of TEST_ENDPOINTS) {
        const description = endpoint.replace('/api/', '').replace(/\//g, ' → ');
        await testEndpoint(endpoint, description);
    }
    
    console.log('\n=====================================');
    console.log('🏁 API Tests Complete!');
}

// Run the tests
runTests().catch(console.error); 