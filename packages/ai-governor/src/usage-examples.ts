import { AIGovernor, Query, ManifestContext } from './AIGovernor';

/**
 * Comprehensive usage examples for AI-BOS Ollama integration
 * Demonstrates various use cases and best practices
 */
export class AIBOSOllamaUsageExamples {
  private aiGovernor: AIGovernor;

  constructor() {
    this.aiGovernor = new AIGovernor({
      validationRules: {
        maxResponseLength: 5000,
        minConfidence: 0.6,
        requiredSources: false,
        prohibitedContent: ['sensitive', 'confidential'],
        allowedDomains: ['example.com'],
        contentFilters: ['inappropriate', 'offensive'],
      },
      auditEnabled: true,
    });
  }

  /**
   * EXAMPLE 1: Basic Ollama Usage
   * Simple text generation with Llama 2
   */
  async basicOllamaUsage() {
    console.log('=== BASIC OLLAMA USAGE ===');

    const query: Query = {
      id: 'example_1',
      query: 'Explain quantum computing in simple terms',
      userId: 'user123',
      timestamp: new Date().toISOString(),
      tenantId: 'tenant456',
    };

    const context: ManifestContext = {
      manifestId: 'manifest_001',
      version: '1.0.0',
      permissions: ['ai_access'],
      policies: {},
      constraints: {},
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
      const response = await this.aiGovernor.processQuery(query, context);
      console.log('Response:', response.content);
      console.log('Confidence:', response.confidence);
      console.log('Timestamp:', response.timestamp);
    } catch (error) {
      console.error('Error:', error);
    }
  }

  /**
   * Run all examples
   */
  async runAllExamples() {
    console.log('🚀 Running AI-BOS Ollama Usage Examples\n');

    try {
      await this.basicOllamaUsage();
      console.log('\n✅ All examples completed successfully!');
    } catch (error) {
      console.error('\n❌ Error running examples:', error);
    }
  }
}
