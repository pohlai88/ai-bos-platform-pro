import http from 'http';

async function testPort(port) {
    return new Promise((resolve) => {
        const req = http.request({
            hostname: 'localhost',
            port: port,
            path: '/',
            method: 'GET',
            timeout: 5000
        }, (res) => {
            resolve({ port, status: res.statusCode, running: true });
        });

        req.on('error', (err) => {
            resolve({ port, error: err.message, running: false });
        });

        req.on('timeout', () => {
            req.destroy();
            resolve({ port, error: 'timeout', running: false });
        });

        req.end();
    });
}

async function checkServer() {
    console.log('🔍 Checking server status...');

    // Test common ports
    const ports = [3000, 3001, 3002, 8000, 8080];

    for (const port of ports) {
        console.log(`\nTesting port ${port}...`);
        const result = await testPort(port);

        if (result.running) {
            console.log(`✅ Server is running on port ${port} (Status: ${result.status})`);

            // Test API endpoint on this port
            console.log(`Testing API endpoint on port ${port}...`);
            const apiResult = await testPort(port, '/api/hello');
            if (apiResult.running) {
                console.log(`✅ API endpoint responding on port ${port}`);
                return port;
            }
        } else {
            console.log(`❌ Port ${port}: ${result.error}`);
        }
    }

    console.log('\n❌ No server found on any common ports');
    return null;
}

checkServer().then((port) => {
    if (port) {
        console.log(`\n🎉 Server found on port ${port}!`);
        console.log(`You can test the API at: http://localhost:${port}/api/hello`);
    } else {
        console.log('\n💡 To start the server:');
        console.log('1. cd apps/backend');
        console.log('2. pnpm dev');
    }
});
