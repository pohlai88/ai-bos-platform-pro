import http from 'http';

function testServer() {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3001,
            path: '/api/hello',
            method: 'GET'
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                console.log('✅ Server is running!');
                console.log(`Status: ${res.statusCode}`);
                console.log(`Response: ${data}`);
                resolve();
            });
        });

        req.on('error', (err) => {
            console.log('❌ Server is not running or not accessible');
            console.log(`Error: ${err.message}`);
            reject(err);
        });

        req.end();
    });
}

testServer().catch(() => {
    console.log('\n💡 To start the server, run: cd apps/backend && pnpm dev');
}); 