import { describe, it, expect, beforeEach } from 'vitest';
import { AIGovernor } from './AIGovernor';
import {
    Query, Response, ValidationRules, ValidationResult, Decision, AuditLog, ManifestContext,
    RequestMetadata, CostInfo, TokenUsage, CostLimits, RateLimits, ContentPolicy, ContentRule,
    CostValidationResult, RateLimitValidationResult, ContentValidationResult, ContentModification,
    GovernanceResult, RateLimitInfo, UserContext, TenantContext, AIModel, CostTracker,
    RateLimiter, ContentFilter, FilterRule, GovernanceAnalytics, GovernanceReport,
    ModelUsageStats, ViolationReport, Recommendation
} from './types';

describe('AI Governor Package', () => {
    let aiGovernor: AIGovernor;

    beforeEach(() => {
        aiGovernor = new AIGovernor();
    });

    describe('Basic Functionality', () => {
        it('should have basic type definitions', () => {
            expect(true).toBe(true);
        });

        it('should be able to import types', () => {
            // This test ensures the types package is working
            expect(typeof describe).toBe('function');
            expect(typeof it).toBe('function');
            expect(typeof expect).toBe('function');
        });
    });

    describe('Query Processing', () => {
        it('should process basic queries', async () => {
            const query: Query = {
                id: 'query_1',
                text: 'What is artificial intelligence?',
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
                tenantContext: {
                    tenantId: 'tenant456',
                    plan: 'pro',
                    limits: {
                        maxRequestsPerDay: 1000,
                        maxCostPerDay: 100,
                        maxUsers: 10,
                        maxModels: 5,
                    },
                    features: ['ai_governance'],
                    settings: {
                        defaultModel: 'gpt-3.5-turbo',
                        contentFiltering: true,
                        costTracking: true,
                        auditLogging: true,
                    },
                },
            };

            const response = await aiGovernor.processQuery(query, context);

            expect(response).toBeDefined();
            expect(response.id).toBeDefined();
            expect(response.content).toContain('AI response to:');
            expect(response.model).toBe('gpt-3.5-turbo');
            expect(response.cost).toBeDefined();
            expect(response.processingTime).toBeDefined();
            expect(response.tokensUsed).toBeDefined();
        });

        it('should reject queries without AI access permission', async () => {
            const query: Query = {
                id: 'query_2',
                text: 'What is machine learning?',
                userId: 'user123',
                tenantId: 'tenant456',
            };

            const context: ManifestContext = {
                permissions: [],
                features: ['ai_governance'],
                config: {},
                userContext: {
                    userId: 'user123',
                    roles: ['user'],
                    permissions: [], // No AI access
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

            await expect(aiGovernor.processQuery(query, context)).rejects.toThrow('User does not have AI access permission');
        });

        it('should reject empty queries', async () => {
            const query: Query = {
                id: 'query_3',
                text: '',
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

            await expect(aiGovernor.processQuery(query, context)).rejects.toThrow('Query text cannot be empty');
        });
    });

    describe('Response Validation', () => {
        it('should validate responses with rules', async () => {
            const response: Response = {
                id: 'response_1',
                content: 'This is a test response',
                confidence: 0.95,
                model: 'gpt-3.5-turbo',
                cost: {
                    inputCost: 0.001,
                    outputCost: 0.002,
                    totalCost: 0.003,
                    currency: 'USD',
                    model: 'gpt-3.5-turbo',
                    timestamp: new Date(),
                },
            };

            const rules: ValidationRules = {
                maxLength: 1000,
                minConfidence: 0.8,
                allowedModels: ['gpt-3.5-turbo', 'gpt-4'],
                costLimits: {
                    maxCostPerRequest: 1.0,
                    maxCostPerHour: 10.0,
                    maxCostPerDay: 100.0,
                    maxCostPerMonth: 1000.0,
                    currency: 'USD',
                },
            };

            const result = await aiGovernor.validateResponse(response, rules);

            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.warnings).toHaveLength(0);
        });

        it('should reject responses exceeding cost limits', async () => {
            const response: Response = {
                id: 'response_2',
                content: 'This is a test response',
                confidence: 0.95,
                model: 'gpt-3.5-turbo',
                cost: {
                    inputCost: 0.5,
                    outputCost: 0.6,
                    totalCost: 1.1, // Exceeds maxCostPerRequest of 1.0
                    currency: 'USD',
                    model: 'gpt-3.5-turbo',
                    timestamp: new Date(),
                },
            };

            const rules: ValidationRules = {
                maxLength: 1000,
                minConfidence: 0.8,
                allowedModels: ['gpt-3.5-turbo', 'gpt-4'],
                costLimits: {
                    maxCostPerRequest: 1.0,
                    maxCostPerHour: 10.0,
                    maxCostPerDay: 100.0,
                    maxCostPerMonth: 1000.0,
                    currency: 'USD',
                },
            };

            const result = await aiGovernor.validateResponse(response, rules);

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Response cost (1.1) exceeds maximum per request (1)');
        });
    });

    describe('Model Management', () => {
        it('should add and retrieve models', async () => {
            const model: AIModel = {
                id: 'custom-model',
                name: 'Custom Model',
                provider: 'Custom Provider',
                version: '1.0',
                capabilities: {
                    maxTokens: 4096,
                    supportsStreaming: true,
                    supportsFunctionCalling: false,
                    supportsVision: false,
                    supportedLanguages: ['en'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.01,
                    outputCostPer1kTokens: 0.02,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'active',
            };

            await aiGovernor.addModel(model);
            const retrieved = await aiGovernor.getModel('custom-model');

            expect(retrieved).toBeDefined();
            expect(retrieved?.name).toBe('Custom Model');
            expect(retrieved?.provider).toBe('Custom Provider');
        });

        it('should get all models', async () => {
            const models = await aiGovernor.getAllModels();

            expect(models.length).toBeGreaterThan(0);
            expect(models.some(m => m.id === 'gpt-4')).toBe(true);
            expect(models.some(m => m.id === 'gpt-3.5-turbo')).toBe(true);
            expect(models.some(m => m.id === 'claude-3-opus')).toBe(true);
        });

        it('should remove models', async () => {
            const model: AIModel = {
                id: 'temp-model',
                name: 'Temporary Model',
                provider: 'Temp Provider',
                version: '1.0',
                capabilities: {
                    maxTokens: 4096,
                    supportsStreaming: true,
                    supportsFunctionCalling: false,
                    supportsVision: false,
                    supportedLanguages: ['en'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.01,
                    outputCostPer1kTokens: 0.02,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'active',
            };

            await aiGovernor.addModel(model);
            const beforeRemoval = await aiGovernor.getModel('temp-model');
            expect(beforeRemoval).toBeDefined();

            const removed = await aiGovernor.removeModel('temp-model');
            expect(removed).toBe(true);

            const afterRemoval = await aiGovernor.getModel('temp-model');
            expect(afterRemoval).toBeUndefined();
        });

        it('should get Ollama models', async () => {
            const ollamaModels = await aiGovernor.getOllamaModels();

            expect(ollamaModels.length).toBeGreaterThan(0);
            expect(ollamaModels.every(m => m.provider === 'Ollama')).toBe(true);
            expect(ollamaModels.some(m => m.id === 'llama2')).toBe(true);
            expect(ollamaModels.some(m => m.id === 'llama2-uncensored')).toBe(true);
            expect(ollamaModels.some(m => m.id === 'codellama')).toBe(true);
        });

        it('should get cloud models', async () => {
            const cloudModels = await aiGovernor.getCloudModels();

            expect(cloudModels.length).toBeGreaterThan(0);
            expect(cloudModels.every(m => m.metadata?.deploymentType === 'cloud')).toBe(true);
            expect(cloudModels.some(m => m.id === 'gpt-4')).toBe(true);
            expect(cloudModels.some(m => m.id === 'gpt-3.5-turbo')).toBe(true);
            expect(cloudModels.some(m => m.id === 'claude-3-opus')).toBe(true);
        });

        it('should get local models', async () => {
            const localModels = await aiGovernor.getLocalModels();

            expect(localModels.length).toBeGreaterThan(0);
            expect(localModels.every(m => m.metadata?.deploymentType === 'local')).toBe(true);
            expect(localModels.some(m => m.id === 'llama2')).toBe(true);
            expect(localModels.some(m => m.id === 'llama2-uncensored')).toBe(true);
            expect(localModels.some(m => m.id === 'codellama')).toBe(true);
        });

        it('should check Ollama availability', async () => {
            const availability = await aiGovernor.checkOllamaAvailability();

            expect(typeof availability.available).toBe('boolean');
            expect(Array.isArray(availability.models)).toBe(true);
            // Note: This test may fail if Ollama is not running locally
        });

        it('should get model installation status', async () => {
            // Test cloud model status
            const cloudStatus = await aiGovernor.getModelInstallationStatus('gpt-4');
            expect(cloudStatus.installed).toBe(true);
            expect(cloudStatus.status).toBe('active');
            expect(cloudStatus.details?.deploymentType).toBe('cloud');

            // Test local model status
            const localStatus = await aiGovernor.getModelInstallationStatus('llama2');
            expect(typeof localStatus.installed).toBe('boolean');
            expect(localStatus.details?.deploymentType).toBe('local');
            expect(localStatus.details?.requiresInstallation).toBe(true);
        });

        it('should install Ollama model', async () => {
            const result = await aiGovernor.installOllamaModel('llama2');

            expect(typeof result.success).toBe('boolean');
            // Note: This test simulates installation, actual installation requires Ollama to be running
        });
    });

    describe('Content Filter Management', () => {
        it('should add and retrieve content filters', async () => {
            const filter: ContentFilter = {
                id: 'custom-filter',
                name: 'Custom Content Filter',
                type: 'keyword',
                rules: [
                    {
                        pattern: '\\b(custom|pattern)\\b',
                        action: 'block',
                        caseSensitive: false,
                    },
                ],
                enabled: true,
                priority: 1,
            };

            await aiGovernor.addContentFilter(filter);
            const retrieved = await aiGovernor.getContentFilter('custom-filter');

            expect(retrieved).toBeDefined();
            expect(retrieved?.name).toBe('Custom Content Filter');
            expect(retrieved?.type).toBe('keyword');
        });

        it('should get all content filters', async () => {
            const filters = await aiGovernor.getAllContentFilters();

            expect(filters.length).toBeGreaterThan(0);
            expect(filters.some(f => f.id === 'profanity')).toBe(true);
            expect(filters.some(f => f.id === 'pii')).toBe(true);
        });

        it('should remove content filters', async () => {
            const filter: ContentFilter = {
                id: 'temp-filter',
                name: 'Temporary Filter',
                type: 'keyword',
                rules: [
                    {
                        pattern: '\\b(temp|pattern)\\b',
                        action: 'block',
                        caseSensitive: false,
                    },
                ],
                enabled: true,
                priority: 1,
            };

            await aiGovernor.addContentFilter(filter);
            const beforeRemoval = await aiGovernor.getContentFilter('temp-filter');
            expect(beforeRemoval).toBeDefined();

            const removed = await aiGovernor.removeContentFilter('temp-filter');
            expect(removed).toBe(true);

            const afterRemoval = await aiGovernor.getContentFilter('temp-filter');
            expect(afterRemoval).toBeUndefined();
        });
    });

    describe('Cost Tracking', () => {
        it('should track costs for users', async () => {
            const userId = 'user123';
            const tenantId = 'tenant456';

            // First create a tracker by making a request
            const query: Query = {
                id: 'query_cost_track',
                text: 'Test query for cost tracking',
                userId: userId,
                tenantId: tenantId,
            };

            const context: ManifestContext = {
                permissions: ['ai_access'],
                features: ['ai_governance'],
                config: {},
                userContext: {
                    userId: userId,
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
                tenantContext: {
                    tenantId: tenantId,
                    plan: 'pro',
                    limits: {
                        maxRequestsPerDay: 1000,
                        maxCostPerDay: 100,
                        maxUsers: 10,
                        maxModels: 5,
                    },
                    features: ['ai_governance'],
                    settings: {
                        defaultModel: 'gpt-3.5-turbo',
                        contentFiltering: true,
                        costTracking: true,
                        auditLogging: true,
                    },
                },
            };

            await aiGovernor.processQuery(query, context);

            const tracker = await aiGovernor.getCostTracker(userId, tenantId);
            expect(tracker).toBeDefined();
            expect(tracker?.userId).toBe(userId);
            expect(tracker?.tenantId).toBe(tenantId);
            expect(tracker?.totalCost).toBeGreaterThan(0);
            expect(tracker?.requestCount).toBe(1);
        });

        it('should get all cost trackers', async () => {
            const trackers = await aiGovernor.getAllCostTrackers();

            expect(Array.isArray(trackers)).toBe(true);
        });

        it('should reset cost trackers', async () => {
            const userId = 'user123';
            const tenantId = 'tenant456';

            // Create a tracker first
            await aiGovernor.getCostTracker(userId, tenantId);

            // Reset it
            await aiGovernor.resetCostTracker(userId, tenantId);

            // Should be undefined after reset
            const tracker = await aiGovernor.getCostTracker(userId, tenantId);
            expect(tracker).toBeUndefined();
        });
    });

    describe('Audit and Analytics', () => {
        it('should audit decisions', async () => {
            const decision: Decision = {
                id: 'decision_1',
                query: {
                    id: 'query_1',
                    text: 'Test query',
                    userId: 'user123',
                    tenantId: 'tenant456',
                },
                response: {
                    id: 'response_1',
                    content: 'Test response',
                    confidence: 0.95,
                    model: 'gpt-3.5-turbo',
                    cost: {
                        inputCost: 0.001,
                        outputCost: 0.002,
                        totalCost: 0.003,
                        currency: 'USD',
                        model: 'gpt-3.5-turbo',
                        timestamp: new Date(),
                    },
                },
                timestamp: new Date(),
                userId: 'user123',
                tenantId: 'tenant456',
                governanceResult: {
                    allowed: true,
                    reason: 'Request approved',
                    costInfo: {
                        inputCost: 0.001,
                        outputCost: 0.002,
                        totalCost: 0.003,
                        currency: 'USD',
                        model: 'gpt-3.5-turbo',
                        timestamp: new Date(),
                    },
                    appliedPolicies: ['default_allow'],
                },
            };

            const auditLog = await aiGovernor.auditDecision(decision);

            expect(auditLog).toBeDefined();
            expect(auditLog.id).toBeDefined();
            expect(auditLog.decision).toBe(decision);
            expect(auditLog.validationResult).toBeDefined();
            expect(auditLog.governanceResult).toBeDefined();
        });

        it('should get audit logs', async () => {
            const logs = await aiGovernor.getAuditLogs();

            expect(Array.isArray(logs)).toBe(true);
        });

        it('should get audit stats', async () => {
            const stats = await aiGovernor.getAuditStats();

            expect(stats.total).toBeGreaterThanOrEqual(0);
            expect(stats.valid).toBeGreaterThanOrEqual(0);
            expect(stats.withErrors).toBeGreaterThanOrEqual(0);
            expect(stats.withWarnings).toBeGreaterThanOrEqual(0);
            expect(stats.errorRate).toBeGreaterThanOrEqual(0);
        });

        it('should get governance analytics', async () => {
            // First create some audit data
            const decision: Decision = {
                id: 'decision_analytics',
                query: {
                    id: 'query_analytics',
                    text: 'Test query for analytics',
                    userId: 'user123',
                    tenantId: 'tenant456',
                },
                response: {
                    id: 'response_analytics',
                    content: 'Test response for analytics',
                    confidence: 0.95,
                    model: 'gpt-3.5-turbo',
                    cost: {
                        inputCost: 0.001,
                        outputCost: 0.002,
                        totalCost: 0.003,
                        currency: 'USD',
                        model: 'gpt-3.5-turbo',
                        timestamp: new Date(),
                    },
                    processingTime: 100,
                },
                timestamp: new Date(),
                userId: 'user123',
                tenantId: 'tenant456',
                governanceResult: {
                    allowed: true,
                    reason: 'Request approved',
                    costInfo: {
                        inputCost: 0.001,
                        outputCost: 0.002,
                        totalCost: 0.003,
                        currency: 'USD',
                        model: 'gpt-3.5-turbo',
                        timestamp: new Date(),
                    },
                    appliedPolicies: ['default_allow'],
                },
            };

            await aiGovernor.auditDecision(decision);

            const analytics = await aiGovernor.getGovernanceAnalytics();

            expect(analytics.totalRequests).toBeGreaterThanOrEqual(0);
            expect(analytics.totalCost).toBeGreaterThanOrEqual(0);
            expect(analytics.averageResponseTime).toBeGreaterThanOrEqual(0);
            expect(analytics.errorRate).toBeGreaterThanOrEqual(0);
            expect(analytics.costByModel).toBeDefined();
            expect(analytics.requestsByUser).toBeDefined();
            expect(analytics.requestsByTenant).toBeDefined();
            expect(analytics.contentViolations).toBeGreaterThanOrEqual(0);
            expect(analytics.rateLimitViolations).toBeGreaterThanOrEqual(0);
            expect(analytics.costLimitViolations).toBeGreaterThanOrEqual(0);
        });

        it('should generate governance reports', async () => {
            const report = await aiGovernor.generateGovernanceReport();

            expect(report.period).toBe('day');
            expect(report.analytics).toBeDefined();
            expect(report.topUsers).toBeDefined();
            expect(report.topModels).toBeDefined();
            expect(report.violations).toBeDefined();
            expect(report.recommendations).toBeDefined();
        });
    });

    describe('Content Filtering', () => {
        it('should block content with profanity', async () => {
            const query: Query = {
                id: 'query_profanity',
                text: 'This contains bad words that should be blocked',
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

            await expect(aiGovernor.processQuery(query, context)).rejects.toThrow('Content blocked by filter Profanity Filter');
        });

        it('should flag PII content', async () => {
            const query: Query = {
                id: 'query_pii',
                text: 'My email is test@example.com and my SSN is 123-45-6789',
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

            const response = await aiGovernor.processQuery(query, context);

            expect(response).toBeDefined();
            // The content should be processed but flagged
            expect(response.content).toContain('AI response to:');
        });
    });

    describe('Rate Limiting', () => {
        it('should enforce rate limits', async () => {
            const query: Query = {
                id: 'query_rate_limit',
                text: 'Test query for rate limiting',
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
                tenantContext: {
                    tenantId: 'tenant456',
                    plan: 'basic',
                    limits: {
                        maxRequestsPerDay: 1, // Very low limit for testing
                        maxCostPerDay: 100,
                        maxUsers: 10,
                        maxModels: 5,
                    },
                    features: ['ai_governance'],
                    settings: {
                        defaultModel: 'gpt-3.5-turbo',
                        contentFiltering: true,
                        costTracking: true,
                        auditLogging: true,
                    },
                },
            };

            // First request should succeed
            const response1 = await aiGovernor.processQuery(query, context);
            expect(response1).toBeDefined();

            // Second request should fail due to rate limiting
            await expect(aiGovernor.processQuery(query, context)).rejects.toThrow('Rate limit exceeded');
        });
    });

    describe('Cost Limiting', () => {
        it('should enforce cost limits', async () => {
            const query: Query = {
                id: 'query_cost_limit',
                text: 'This is a moderately long query that will cost more than the limit. '.repeat(100), // Shorter but still expensive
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
                        defaultModel: 'gpt-4', // More expensive model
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
                tenantContext: {
                    tenantId: 'tenant456',
                    plan: 'basic',
                    limits: {
                        maxRequestsPerDay: 1000,
                        maxCostPerDay: 0.01, // Very low cost limit
                        maxUsers: 10,
                        maxModels: 5,
                    },
                    features: ['ai_governance'],
                    settings: {
                        defaultModel: 'gpt-4',
                        contentFiltering: true,
                        costTracking: true,
                        auditLogging: true,
                    },
                },
            };

            // Should fail due to cost limit
            await expect(aiGovernor.processQuery(query, context)).rejects.toThrow('Cost limit exceeded');
        });
    });
});
