// AI-BOS Ollama Integration Usage Examples
import { AIGovernor } from './AIGovernor';
import { Query, ManifestContext } from './types';

/**
 * COMPREHENSIVE USAGE GUIDE FOR OLLAMA MODELS IN AI-BOS
 *
 * This file demonstrates how to integrate and use Ollama models
 * in your AI-BOS platform for various use cases.
 */

export class AIBOSOllamaUsageExamples {
  private aiGovernor: AIGovernor;

  constructor() {
    this.aiGovernor = new AIGovernor();
  }

  /**
   * EXAMPLE 1: Basic Ollama Model Usage
   * Shows how to use Ollama models for simple text generation
   */
  async basicOllamaUsage() {
    console.log('=== BASIC OLLAMA USAGE ===');

    const query: Query = {
      id: 'example_1',
      text: 'Explain artificial intelligence in simple terms',
      userId: 'user123',
      tenantId: 'tenant456',
    };

    const context: ManifestContext = {
      permissions: ['ai_access'],
      features: ['ai_governance'],
      config: {},
      userContext: {
        userId: 'user123',
        roles: ['user'],
        permissions: ['ai_access'],
        preferences: {
          defaultModel: 'llama2', // Use Ollama model
          maxResponseLength: 1000,
          contentFiltering: true,
          costAlerts: true,
        },
        usageStats: {
          totalRequests: 0,
          totalCost: 0,
          averageResponseTime: 0,
          lastRequestTime: new Date(),
        },
      },
    };

    try {
      const response = await this.aiGovernor.processQuery(query, context);
      console.log('Response:', response.content);
      console.log('Model used:', response.model);
      console.log('Cost:', response.cost?.totalCost);
      console.log('Processing time:', response.processingTime);
    } catch (error) {
      console.error('Error:', error);
    }
  }

  /**
   * EXAMPLE 2: Code Generation with Code Llama
   * Demonstrates using Code Llama for programming tasks
   */
  async codeGenerationExample() {
    console.log('=== CODE GENERATION WITH CODE LLAMA ===');

    const query: Query = {
      id: 'example_2',
      text: 'Write a Python function to calculate the fibonacci sequence',
      userId: 'user123',
      tenantId: 'tenant456',
    };

    const context: ManifestContext = {
      permissions: ['ai_access'],
      features: ['ai_governance'],
      config: {},
      userContext: {
        userId: 'user123',
        roles: ['developer'],
        permissions: ['ai_access', 'code_generation'],
        preferences: {
          defaultModel: 'codellama', // Use Code Llama
          maxResponseLength: 2000,
          contentFiltering: false, // Less filtering for code
          costAlerts: true,
        },
        usageStats: {
          totalRequests: 0,
          totalCost: 0,
          averageResponseTime: 0,
          lastRequestTime: new Date(),
        },
      },
    };

    try {
      const response = await this.aiGovernor.processQuery(query, context);
      console.log('Generated Code:', response.content);
      console.log('Model used:', response.model);
    } catch (error) {
      console.error('Error:', error);
    }
  }

  /**
   * EXAMPLE 3: Streaming Responses
   * Shows how to use streaming for real-time responses
   */
  async streamingExample() {
    console.log('=== STREAMING RESPONSES ===');

    const query: Query = {
      id: 'example_3',
      text: 'Write a short story about a robot learning to paint',
      userId: 'user123',
      tenantId: 'tenant456',
    };

    const context: ManifestContext = {
      permissions: ['ai_access'],
      features: ['ai_governance'],
      config: {},
      userContext: {
        userId: 'user123',
        roles: ['user'],
        permissions: ['ai_access'],
        preferences: {
          defaultModel: 'llama2',
          maxResponseLength: 500,
          contentFiltering: true,
          costAlerts: true,
        },
        usageStats: {
          totalRequests: 0,
          totalCost: 0,
          averageResponseTime: 0,
          lastRequestTime: new Date(),
        },
      },
    };

    try {
      console.log('Streaming response:');
      for await (const chunk of this.aiGovernor.generateStreamResponse(query, context)) {
        process.stdout.write(chunk);
      }
      console.log('\n--- End of stream ---');
    } catch (error) {
      console.error('Error:', error);
    }
  }

  /**
   * EXAMPLE 4: Model Management
   * Shows how to manage Ollama models
   */
  async modelManagementExample() {
    console.log('=== MODEL MANAGEMENT ===');

    // Check available models
    const ollamaModels = await this.aiGovernor.getOllamaModels();
    console.log('Available Ollama models:', ollamaModels.map(m => m.id));

    // Check installation status
    for (const model of ollamaModels) {
      const status = await this.aiGovernor.getModelInstallationStatus(model.id);
      console.log(`${model.id}: ${status.installed ? 'Installed' : 'Not installed'}`);
    }

    // Install a model
    console.log('Installing llama2...');
    const installResult = await this.aiGovernor.installOllamaModelViaService('llama2');
    console.log('Installation result:', installResult);

    // Get model info
    const modelInfo = await this.aiGovernor.getOllamaModelInfo('llama2');
    console.log('Model info:', modelInfo);
  }

  /**
   * EXAMPLE 5: Cost Comparison
   * Compares costs between Ollama and cloud models
   */
  async costComparisonExample() {
    console.log('=== COST COMPARISON ===');

    const query: Query = {
      id: 'example_5',
      text: 'Explain quantum computing in 100 words',
      userId: 'user123',
      tenantId: 'tenant456',
    };

    // Test with Ollama model (free)
    const ollamaContext: ManifestContext = {
      permissions: ['ai_access'],
      features: ['ai_governance'],
      config: {},
      userContext: {
        userId: 'user123',
        roles: ['user'],
        permissions: ['ai_access'],
        preferences: {
          defaultModel: 'llama2',
          maxResponseLength: 1000,
          contentFiltering: true,
          costAlerts: true,
        },
        usageStats: {
          totalRequests: 0,
          totalCost: 0,
          averageResponseTime: 0,
          lastRequestTime: new Date(),
        },
      },
    };

    // Test with cloud model (paid)
    const cloudContext: ManifestContext = {
      permissions: ['ai_access'],
      features: ['ai_governance'],
      config: {},
      userContext: {
        userId: 'user123',
        roles: ['user'],
        permissions: ['ai_access'],
        preferences: {
          defaultModel: 'gpt-3.5-turbo',
          maxResponseLength: 1000,
          contentFiltering: true,
          costAlerts: true,
        },
        usageStats: {
          totalRequests: 0,
          totalCost: 0,
          averageResponseTime: 0,
          lastRequestTime: new Date(),
        },
      },
    };

    try {
      // Ollama response
      const ollamaResponse = await this.aiGovernor.processQuery(query, ollamaContext);
      console.log('Ollama cost:', ollamaResponse.cost?.totalCost);
      console.log('Ollama processing time:', ollamaResponse.processingTime);

      // Cloud response
      const cloudResponse = await this.aiGovernor.processQuery(query, cloudContext);
      console.log('Cloud cost:', cloudResponse.cost?.totalCost);
      console.log('Cloud processing time:', cloudResponse.processingTime);

      const costSavings = (cloudResponse.cost?.totalCost || 0) - (ollamaResponse.cost?.totalCost || 0);
      console.log(`Cost savings with Ollama: $${costSavings.toFixed(6)}`);
    } catch (error) {
      console.error('Error:', error);
    }
  }

  /**
   * EXAMPLE 6: Production Deployment Strategy
   * Shows how to implement a hybrid approach
   */
  async productionDeploymentExample() {
    console.log('=== PRODUCTION DEPLOYMENT STRATEGY ===');

    // Strategy 1: Development/Testing with Ollama
    console.log('Strategy 1: Use Ollama for development/testing');
    console.log('- Free to use');
    console.log('- No API rate limits');
    console.log('- Privacy for sensitive data');
    console.log('- Offline development');

    // Strategy 2: Hybrid Production
    console.log('\nStrategy 2: Hybrid production approach');
    console.log('- Use Ollama for non-critical, cost-sensitive tasks');
    console.log('- Use cloud models for high-performance, critical tasks');
    console.log('- Implement fallback mechanisms');

    // Strategy 3: Model Selection Logic
    console.log('\nStrategy 3: Smart model selection');
    const modelSelectionLogic = {
      'development': 'llama2',
      'testing': 'llama2',
      'code_generation': 'codellama',
      'production_critical': 'gpt-4',
      'production_general': 'gpt-3.5-turbo',
      'cost_sensitive': 'llama2',
      'privacy_critical': 'llama2',
    };

    console.log('Model selection logic:', modelSelectionLogic);
  }

  /**
   * EXAMPLE 7: Performance Monitoring
   * Shows how to monitor Ollama model performance
   */
  async performanceMonitoringExample() {
    console.log('=== PERFORMANCE MONITORING ===');

    // Get analytics
    const analytics = await this.aiGovernor.getGovernanceAnalytics();
    console.log('Total requests:', analytics.totalRequests);
    console.log('Total cost:', analytics.totalCost);
    console.log('Average response time:', analytics.averageResponseTime);
    console.log('Cost by model:', analytics.costByModel);

    // Get governance report
    const report = await this.aiGovernor.generateGovernanceReport();
    console.log('Top models:', report.topModels.map(m => `${m.model}: $${m.totalCost}`));
    console.log('Recommendations:', report.recommendations.map(r => r.title));
  }

  /**
   * EXAMPLE 8: Error Handling and Fallbacks
   * Shows how to handle Ollama service failures
   */
  async errorHandlingExample() {
    console.log('=== ERROR HANDLING AND FALLBACKS ===');

    const query: Query = {
      id: 'example_8',
      text: 'What is machine learning?',
      userId: 'user123',
      tenantId: 'tenant456',
    };

    const context: ManifestContext = {
      permissions: ['ai_access'],
      features: ['ai_governance'],
      config: {},
      userContext: {
        userId: 'user123',
        roles: ['user'],
        permissions: ['ai_access'],
        preferences: {
          defaultModel: 'llama2',
          maxResponseLength: 1000,
          contentFiltering: true,
          costAlerts: true,
        },
        usageStats: {
          totalRequests: 0,
          totalCost: 0,
          averageResponseTime: 0,
          lastRequestTime: new Date(),
        },
      },
    };

    try {
      // Try Ollama first
      const response = await this.aiGovernor.processQuery(query, context);
      console.log('Success with Ollama:', response.model);
    } catch (error) {
      console.log('Ollama failed, trying cloud fallback...');

      // Fallback to cloud model
      context.userContext!.preferences.defaultModel = 'gpt-3.5-turbo';
      try {
        const fallbackResponse = await this.aiGovernor.processQuery(query, context);
        console.log('Success with cloud fallback:', fallbackResponse.model);
      } catch (fallbackError) {
        console.error('Both Ollama and cloud failed:', fallbackError);
      }
    }
  }

  /**
   * Run all examples
   */
  async runAllExamples() {
    console.log('🚀 AI-BOS OLLAMA INTEGRATION EXAMPLES\n');

    await this.basicOllamaUsage();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.codeGenerationExample();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.streamingExample();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.modelManagementExample();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.costComparisonExample();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.productionDeploymentExample();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.performanceMonitoringExample();
    console.log('\n' + '='.repeat(50) + '\n');

    await this.errorHandlingExample();
    console.log('\n' + '='.repeat(50) + '\n');

    console.log('✅ All examples completed!');
  }
}

// Usage:
// const examples = new AIBOSOllamaUsageExamples();
// examples.runAllExamples();
