// Test Live Ollama Integration for AI-BOS
const { execSync } = require('child_process');

async function testLiveOllamaIntegration() {
    console.log('🚀 Testing AI-BOS Live Ollama Integration\n');

    try {
        // 1. Check if Ollama is running
        console.log('1. Checking Ollama service...');
        try {
            const ollamaResponse = execSync('curl http://localhost:11434/api/tags', { encoding: 'utf8' });
            const ollamaData = JSON.parse(ollamaResponse);
            console.log('✅ Ollama is running on localhost:11434');
            console.log('📋 Available models:', ollamaData.models.map(m => m.name));
        } catch (error) {
            console.log('❌ Ollama is not running. Please start it with: ollama serve');
            return;
        }

        // 2. Check if our configured models are installed
        console.log('\n2. Checking AI-BOS configured models...');
        const ollamaResponse = execSync('curl http://localhost:11434/api/tags', { encoding: 'utf8' });
        const ollamaData = JSON.parse(ollamaResponse);
        const configuredModels = ['llama2', 'codellama', 'mistral'];
        const installedModels = ollamaData.models.map(m => m.name);

        for (const model of configuredModels) {
            const isInstalled = installedModels.some(installed =>
                installed === model || installed.startsWith(model + ':')
            );
            console.log(`   - ${model}: ${isInstalled ? '✅ Installed' : '❌ Not installed'}`);
        }

        // 3. Test direct Ollama query
        console.log('\n3. Testing direct Ollama query...');
        const testQuery = {
            model: 'llama2:latest',
            prompt: 'What is artificial intelligence?',
            stream: false
        };

        const queryResponse = execSync(`curl -X POST http://localhost:11434/api/generate -H "Content-Type: application/json" -d '${JSON.stringify(testQuery)}'`, { encoding: 'utf8' });
        const responseData = JSON.parse(queryResponse);

        console.log('✅ Direct Ollama query successful!');
        console.log(`   Response length: ${responseData.response?.length || 0} characters`);
        console.log(`   Model used: ${responseData.model}`);
        console.log(`   Processing time: ${responseData.total_duration || 0}ms`);

        // 4. Test AI-BOS API (if backend is running)
        console.log('\n4. Testing AI-BOS API integration...');
        try {
            const aibosResponse = execSync(`curl -X POST http://localhost:3001/api/ai/ask -H "Content-Type: application/json" -H "Authorization: Bearer demo-token" -d '{"query": "Hello Ollama! What is AI?", "model": "llama2"}'`, { encoding: 'utf8' });
            const aibosData = JSON.parse(aibosResponse);
            
            console.log('✅ AI-BOS API integration successful!');
            console.log(`   Status: ${aibosData.status}`);
            console.log(`   Message: ${aibosData.message}`);
            if (aibosData.data) {
                console.log(`   Response: ${aibosData.data.response?.substring(0, 100)}...`);
                console.log(`   Model: ${aibosData.data.model}`);
                console.log(`   Processing Time: ${aibosData.data.processingTime}ms`);
            }
        } catch (error) {
            console.log('⚠️  AI-BOS API not accessible (backend may not be running)');
            console.log('   To start backend: cd apps/backend && pnpm dev');
        }

        // 5. Summary
        console.log('\n📊 Live Ollama Integration Summary:');
        console.log('✅ Ollama service is running');
        console.log('✅ Direct Ollama API is working');
        console.log('✅ Model generation is functional');
        
        const installedCount = configuredModels.filter(model =>
            installedModels.some(installed =>
                installed === model || installed.startsWith(model + ':')
            )
        ).length;
        console.log(`📦 Models: ${installedCount}/${configuredModels.length} AI-BOS models installed`);

        if (installedCount === configuredModels.length) {
            console.log('\n🎉 All AI-BOS Ollama models are ready for live integration!');
            console.log('   The AI-BOS platform can now use Ollama for real-time AI processing');
        } else {
            console.log('\n⚠️  Some models are missing. Install them with:');
            console.log('   ollama pull llama2');
            console.log('   ollama pull codellama');
            console.log('   ollama pull mistral');
        }

        console.log('\n🔧 Next Steps:');
        console.log('   1. Start the backend: cd apps/backend && pnpm dev');
        console.log('   2. Start the frontend: cd apps/frontend && pnpm dev');
        console.log('   3. Visit the AI chat interface at: http://localhost:3000/ai-chat');
        console.log('   4. Test the live Ollama integration through the web interface');

    } catch (error) {
        console.error('❌ Error during live Ollama integration test:', error.message);
        console.error('\n🔧 Troubleshooting:');
        console.error('   1. Ensure Ollama is installed: https://ollama.ai');
        console.error('   2. Start Ollama service: ollama serve');
        console.error('   3. Install models: ollama pull llama2');
        console.error('   4. Check if port 11434 is accessible');
    }
}

// Run the test
testLiveOllamaIntegration(); 