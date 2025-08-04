import React from 'react';
import { AIChatInterface } from '../components/AIChatInterface';

export default function AIChatPage() {
  const handleSend = (message: string, model: string) => {
    console.log(`Message sent to ${model}:`, message);
  };

  return (
    <div className='min-h-screen bg-gray-50 py-8'>
      <div className='max-w-4xl mx-auto px-4'>
        {/* Header */}
        <div className='text-center mb-8'>
          <h1 className='text-3xl font-bold text-gray-900 mb-2'>
            🤖 AI-BOS Live Ollama Integration
          </h1>
          <p className='text-lg text-gray-600 mb-4'>
            Experience real-time AI conversations powered by local Ollama models
          </p>
          <div className='flex justify-center space-x-4 text-sm text-gray-500'>
            <span>✅ Ollama Service Running</span>
            <span>✅ Models Installed</span>
            <span>✅ Live Integration Active</span>
          </div>
        </div>

        {/* AI Chat Interface */}
        <div className='bg-white rounded-lg shadow-lg p-6'>
          <AIChatInterface
            models={['llama2', 'codellama', 'mistral']}
            onSend={handleSend}
            className='w-full'
          />
        </div>

        {/* Features */}
        <div className='mt-8 grid grid-cols-1 md:grid-cols-3 gap-6'>
          <div className='bg-white p-6 rounded-lg shadow'>
            <h3 className='text-lg font-semibold text-gray-900 mb-2'>🚀 Local Processing</h3>
            <p className='text-gray-600'>
              All AI processing happens locally on your machine using Ollama, ensuring privacy and
              zero latency.
            </p>
          </div>

          <div className='bg-white p-6 rounded-lg shadow'>
            <h3 className='text-lg font-semibold text-gray-900 mb-2'>💰 Cost Effective</h3>
            <p className='text-gray-600'>
              Local models are completely free to use, with no API costs or usage limits.
            </p>
          </div>

          <div className='bg-white p-6 rounded-lg shadow'>
            <h3 className='text-lg font-semibold text-gray-900 mb-2'>🔒 Privacy First</h3>
            <p className='text-gray-600'>
              Your conversations stay on your device, with no data sent to external servers.
            </p>
          </div>
        </div>

        {/* Model Information */}
        <div className='mt-8 bg-white rounded-lg shadow p-6'>
          <h2 className='text-xl font-semibold text-gray-900 mb-4'>Available Models</h2>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
            <div className='border border-gray-200 rounded-lg p-4'>
              <h3 className='font-medium text-gray-900'>Llama 2</h3>
              <p className='text-sm text-gray-600 mt-1'>
                General purpose AI model for conversations and text generation
              </p>
              <div className='mt-2 text-xs text-gray-500'>
                <span className='inline-block bg-green-100 text-green-800 px-2 py-1 rounded'>
                  Active
                </span>
              </div>
            </div>

            <div className='border border-gray-200 rounded-lg p-4'>
              <h3 className='font-medium text-gray-900'>Code Llama</h3>
              <p className='text-sm text-gray-600 mt-1'>
                Specialized for code generation and programming tasks
              </p>
              <div className='mt-2 text-xs text-gray-500'>
                <span className='inline-block bg-green-100 text-green-800 px-2 py-1 rounded'>
                  Active
                </span>
              </div>
            </div>

            <div className='border border-gray-200 rounded-lg p-4'>
              <h3 className='font-medium text-gray-900'>Mistral</h3>
              <p className='text-sm text-gray-600 mt-1'>
                High-performance model for complex reasoning tasks
              </p>
              <div className='mt-2 text-xs text-gray-500'>
                <span className='inline-block bg-green-100 text-green-800 px-2 py-1 rounded'>
                  Active
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Technical Details */}
        <div className='mt-8 bg-white rounded-lg shadow p-6'>
          <h2 className='text-xl font-semibold text-gray-900 mb-4'>Technical Details</h2>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <div>
              <h3 className='font-medium text-gray-900 mb-2'>Backend Integration</h3>
              <ul className='text-sm text-gray-600 space-y-1'>
                <li>• AI Governor package with OllamaService</li>
                <li>• Real-time model detection and availability</li>
                <li>• Multitenant model access control</li>
                <li>• Cost tracking and usage analytics</li>
              </ul>
            </div>

            <div>
              <h3 className='font-medium text-gray-900 mb-2'>Frontend Features</h3>
              <ul className='text-sm text-gray-600 space-y-1'>
                <li>• Real-time chat interface</li>
                <li>• Model selection dropdown</li>
                <li>• Response metadata display</li>
                <li>• Error handling and loading states</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
