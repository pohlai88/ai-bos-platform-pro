import {
    Query, Response, ValidationRules, ValidationResult, Decision, AuditLog, ManifestContext,
    CostInfo, CostValidationResult, RateLimitValidationResult, ContentModification,
    AIModel, CostTracker, RateLimiter, ContentFilter, GovernanceAnalytics, GovernanceReport,
    ViolationReport, Recommendation
} from './types';
import { OllamaService } from './OllamaService';

export class AIGovernor {
    private auditLogs: AuditLog[] = [];
    private costTrackers: Map<string, CostTracker> = new Map();
    private rateLimiters: Map<string, RateLimiter> = new Map();
    private contentFilters: Map<string, ContentFilter> = new Map();
    private aiModels: Map<string, AIModel> = new Map();
    private userStats: Map<string, any> = new Map();
    // private tenantStats: Map<string, any> = new Map();
    private ollamaService: OllamaService;

    constructor() {
        this.initializeDefaultModels();
        this.initializeDefaultContentFilters();
        this.ollamaService = new OllamaService();
    }

    private initializeDefaultModels(): void {
        const defaultModels: AIModel[] = [
            // Cloud Models (Live/Online)
            {
                id: 'gpt-4',
                name: 'GPT-4',
                provider: 'OpenAI',
                version: '4.0',
                capabilities: {
                    maxTokens: 8192,
                    supportsStreaming: true,
                    supportsFunctionCalling: true,
                    supportsVision: false,
                    supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'ru', 'ja', 'ko', 'zh'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.03,
                    outputCostPer1kTokens: 0.06,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'active',
                metadata: {
                    deploymentType: 'cloud',
                    requiresInternet: true,
                    apiEndpoint: 'https://api.openai.com/v1',
                },
            },
            {
                id: 'gpt-3.5-turbo',
                name: 'GPT-3.5 Turbo',
                provider: 'OpenAI',
                version: '3.5',
                capabilities: {
                    maxTokens: 4096,
                    supportsStreaming: true,
                    supportsFunctionCalling: true,
                    supportsVision: false,
                    supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'ru', 'ja', 'ko', 'zh'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.0015,
                    outputCostPer1kTokens: 0.002,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'active',
                metadata: {
                    deploymentType: 'cloud',
                    requiresInternet: true,
                    apiEndpoint: 'https://api.openai.com/v1',
                },
            },
            {
                id: 'claude-3-opus',
                name: 'Claude 3 Opus',
                provider: 'Anthropic',
                version: '3.0',
                capabilities: {
                    maxTokens: 200000,
                    supportsStreaming: true,
                    supportsFunctionCalling: true,
                    supportsVision: true,
                    supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'ru', 'ja', 'ko', 'zh'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.015,
                    outputCostPer1kTokens: 0.075,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'active',
                metadata: {
                    deploymentType: 'cloud',
                    requiresInternet: true,
                    apiEndpoint: 'https://api.anthropic.com',
                },
            },
            // Local Models (Ollama) - Need to be installed/downloaded
            {
                id: 'llama2',
                name: 'Llama 2',
                provider: 'Ollama',
                version: '2.0',
                capabilities: {
                    maxTokens: 4096,
                    supportsStreaming: true,
                    supportsFunctionCalling: false,
                    supportsVision: false,
                    supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.0, // Free for local models
                    outputCostPer1kTokens: 0.0,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'inactive', // Requires installation
                metadata: {
                    deploymentType: 'local',
                    requiresInternet: false,
                    requiresInstallation: true,
                    installationCommand: 'ollama pull llama2',
                    apiEndpoint: 'http://localhost:11434',
                    modelSize: '7B',
                    downloadSize: '4.1GB',
                },
            },
            {
                id: 'llama2-uncensored',
                name: 'Llama 2 Uncensored',
                provider: 'Ollama',
                version: '2.0',
                capabilities: {
                    maxTokens: 4096,
                    supportsStreaming: true,
                    supportsFunctionCalling: false,
                    supportsVision: false,
                    supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.0,
                    outputCostPer1kTokens: 0.0,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'inactive',
                metadata: {
                    deploymentType: 'local',
                    requiresInternet: false,
                    requiresInstallation: true,
                    installationCommand: 'ollama pull llama2-uncensored',
                    apiEndpoint: 'http://localhost:11434',
                    modelSize: '7B',
                    downloadSize: '4.1GB',
                },
            },
            {
                id: 'codellama',
                name: 'Code Llama',
                provider: 'Ollama',
                version: '1.0',
                capabilities: {
                    maxTokens: 8192,
                    supportsStreaming: true,
                    supportsFunctionCalling: false,
                    supportsVision: false,
                    supportedLanguages: ['en', 'code'],
                },
                pricing: {
                    inputCostPer1kTokens: 0.0,
                    outputCostPer1kTokens: 0.0,
                    currency: 'USD',
                    billingUnit: 'tokens',
                },
                status: 'inactive',
                metadata: {
                    deploymentType: 'local',
                    requiresInternet: false,
                    requiresInstallation: true,
                    installationCommand: 'ollama pull codellama',
                    apiEndpoint: 'http://localhost:11434',
                    modelSize: '7B',
                    downloadSize: '4.1GB',
                    specializedFor: 'code generation',
                },
            },
        ];

        defaultModels.forEach(model => {
            this.aiModels.set(model.id, model);
        });
    }

    private initializeDefaultContentFilters(): void {
        const defaultFilters: ContentFilter[] = [
            {
                id: 'profanity',
                name: 'Profanity Filter',
                type: 'keyword',
                rules: [
                    {
                        pattern: '\\b(bad|word|list)\\b',
                        action: 'block',
                        caseSensitive: false,
                    },
                ],
                enabled: true,
                priority: 1,
            },
            {
                id: 'pii',
                name: 'PII Detection',
                type: 'regex',
                rules: [
                    {
                        pattern: '\\b\\d{3}-\\d{2}-\\d{4}\\b', // SSN pattern
                        action: 'flag',
                        caseSensitive: false,
                    },
                    {
                        pattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b', // Email pattern
                        action: 'flag',
                        caseSensitive: false,
                    },
                ],
                enabled: true,
                priority: 2,
            },
        ];

        defaultFilters.forEach(filter => {
            this.contentFilters.set(filter.id, filter);
        });
    }

    async processQuery(query: Query, context: ManifestContext): Promise<Response> {
        const startTime = Date.now();

        // Validate request
        const validationResult = await this.validateRequest(query, context);
        if (!validationResult.valid) {
            throw new Error(`Request validation failed: ${validationResult.errors.join(', ')}`);
        }

        // Apply content filtering
        const filteredQuery = await this.applyContentFiltering(query);

        // Calculate estimated cost
        const estimatedCost = await this.calculateEstimatedCost(filteredQuery, context);

        // Check cost limits
        const costValidation = await this.validateCostLimits(estimatedCost, context);
        if (!costValidation.withinLimits) {
            throw new Error(`Cost limit exceeded: ${costValidation.limitExceeded}`);
        }

        // Check rate limits
        const rateLimitValidation = await this.validateRateLimits(query, context);
        if (!rateLimitValidation.withinLimits) {
            throw new Error(`Rate limit exceeded: ${rateLimitValidation.limitExceeded}`);
        }

        // Process the query (simulated AI response)
        const response = await this.generateAIResponse(filteredQuery, context);
        const processingTime = Date.now() - startTime;

        // Calculate actual cost
        const actualCost = await this.calculateActualCost(response, context);

        // Update response with cost and timing information
        response.cost = actualCost;
        response.processingTime = processingTime;

        // Track usage
        await this.trackUsage(query, response, context);

        return response;
    }

    private async validateRequest(query: Query, context: ManifestContext): Promise<ValidationResult> {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Basic validation
        if (!query.text || query.text.trim().length === 0) {
            errors.push('Query text cannot be empty');
        }

        if (query.text.length > 10000) {
            errors.push('Query text exceeds maximum length of 10,000 characters');
        }

        // User context validation
        if (context.userContext) {
            if (!context.userContext.permissions.includes('ai_access')) {
                errors.push('User does not have AI access permission');
            }
        }

        // Tenant context validation
        if (context.tenantContext) {
            if (!context.tenantContext.features.includes('ai_governance')) {
                errors.push('Tenant does not have AI governance feature enabled');
            }
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings,
        };
    }

    private async applyContentFiltering(query: Query): Promise<Query> {
        const modifications: ContentModification[] = [];
        let filteredText = query.text;

        for (const filter of this.contentFilters.values()) {
            if (!filter.enabled) continue;

            for (const rule of filter.rules) {
                const regex = new RegExp(rule.pattern, rule.caseSensitive ? 'g' : 'gi');
                const matches = filteredText.match(regex);

                if (matches) {
                    switch (rule.action) {
                        case 'block':
                            throw new Error(`Content blocked by filter ${filter.name}: ${matches[0]}`);
                        case 'flag':
                            modifications.push({
                                type: 'redact',
                                original: matches[0],
                                modified: '[REDACTED]',
                                reason: `Flagged by ${filter.name}`,
                            });
                            break;
                        case 'replace':
                            if (rule.replacement) {
                                filteredText = filteredText.replace(regex, rule.replacement);
                                modifications.push({
                                    type: 'replace',
                                    original: matches[0],
                                    modified: rule.replacement,
                                    reason: `Replaced by ${filter.name}`,
                                });
                            }
                            break;
                    }
                }
            }
        }

        return {
            ...query,
            text: filteredText,
            requestMetadata: {
                ...query.requestMetadata,
                contentModifications: modifications,
            } as any,
        };
    }

    private async calculateEstimatedCost(query: Query, context: ManifestContext): Promise<CostInfo> {
        const model = this.getDefaultModel(context);
        const estimatedTokens = Math.ceil(query.text.length / 4); // Rough estimation
        const estimatedOutputTokens = Math.ceil(estimatedTokens * 0.5);

        const inputCost = (estimatedTokens / 1000) * model.pricing.inputCostPer1kTokens;
        const outputCost = (estimatedOutputTokens / 1000) * model.pricing.outputCostPer1kTokens;

        return {
            inputCost,
            outputCost,
            totalCost: inputCost + outputCost,
            currency: model.pricing.currency,
            model: model.id,
            timestamp: new Date(),
        };
    }

    private async calculateActualCost(response: Response, context: ManifestContext): Promise<CostInfo> {
        const model = this.aiModels.get(response.model) || this.getDefaultModel(context);
        const inputTokens = response.tokensUsed?.inputTokens || 0;
        const outputTokens = response.tokensUsed?.outputTokens || 0;

        const inputCost = (inputTokens / 1000) * model.pricing.inputCostPer1kTokens;
        const outputCost = (outputTokens / 1000) * model.pricing.outputCostPer1kTokens;

        return {
            inputCost,
            outputCost,
            totalCost: inputCost + outputCost,
            currency: model.pricing.currency,
            model: model.id,
            timestamp: new Date(),
        };
    }

    private async validateCostLimits(estimatedCost: CostInfo, context: ManifestContext): Promise<CostValidationResult> {
        const userId = context.userContext?.userId;
        const tenantId = context.tenantContext?.tenantId;

        if (!userId) {
            return { withinLimits: true, currentCost: 0 };
        }

        const userKey = `${userId}_${tenantId || 'default'}`;
        const tracker = this.costTrackers.get(userKey) || this.createCostTracker(userId, tenantId);

        const currentCost = tracker.totalCost + estimatedCost.totalCost;
        const dailyLimit = context.tenantContext?.limits.maxCostPerDay || 100; // Default $100/day

        return {
            withinLimits: currentCost <= dailyLimit,
            currentCost,
            remainingBudget: Math.max(0, dailyLimit - currentCost),
            ...(currentCost > dailyLimit && { limitExceeded: `Daily cost limit of ${dailyLimit} exceeded` }),
        };
    }

    private async validateRateLimits(_query: Query, context: ManifestContext): Promise<RateLimitValidationResult> {
        const userId = context.userContext?.userId;
        const tenantId = context.tenantContext?.tenantId;

        if (!userId) {
            return { withinLimits: true, currentUsage: 0 };
        }

        const rateKey = `rate_${userId}_${tenantId || 'default'}`;
        const rateLimiter = this.rateLimiters.get(rateKey) || this.createRateLimiter(rateKey);

        const now = new Date();
        if (now > rateLimiter.resetTime) {
            rateLimiter.currentUsage = 0;
            rateLimiter.resetTime = new Date(now.getTime() + rateLimiter.window);
        }

        rateLimiter.currentUsage++;

        const dailyLimit = context.tenantContext?.limits.maxRequestsPerDay || 1000; // Default 1000/day

        return {
            withinLimits: rateLimiter.currentUsage <= dailyLimit,
            currentUsage: rateLimiter.currentUsage,
            resetTime: rateLimiter.resetTime,
            ...(rateLimiter.currentUsage > dailyLimit && { limitExceeded: `Daily request limit of ${dailyLimit} exceeded` }),
        };
    }

    private async generateAIResponse(query: Query, context: ManifestContext): Promise<Response> {
        const model = this.getDefaultModel(context);

        // Check if it's an Ollama model
        if (model.provider === 'Ollama') {
            // Check if Ollama service is available
            const isOllamaAvailable = await this.ollamaService.isAvailable();
            if (!isOllamaAvailable) {
                throw new Error(`Ollama service is not available. Please ensure Ollama is running on localhost:11434`);
            }

            // Use Ollama service for local models
            return await this.ollamaService.generateResponse(query, model);
        } else {
            // Simulate cloud model response (would integrate with actual cloud APIs)
            const estimatedTokens = Math.ceil(query.text.length / 4);
            const responseTokens = Math.ceil(estimatedTokens * 0.5);

            const response: Response = {
                id: `response_${Date.now()}`,
                content: `AI response to: ${query.text}\n\nThis is a simulated response from ${model.name}.`,
                confidence: 0.95,
                model: model.id,
                tokensUsed: {
                    inputTokens: estimatedTokens,
                    outputTokens: responseTokens,
                    totalTokens: estimatedTokens + responseTokens,
                    model: model.id,
                },
                metadata: {
                    phase: 'governance',
                    context: context,
                    processingTime: Date.now(),
                },
            };

            return response;
        }
    }

    private async trackUsage(_query: Query, response: Response, context: ManifestContext): Promise<void> {
        const userId = context.userContext?.userId;
        const tenantId = context.tenantContext?.tenantId;

        if (!userId) return;

        const userKey = `${userId}_${tenantId || 'default'}`;
        const tracker = this.costTrackers.get(userKey) || this.createCostTracker(userId, tenantId);

        // Update cost tracker
        tracker.totalCost += response.cost?.totalCost || 0;
        tracker.requestCount++;
        tracker.modelBreakdown[response.model] = (tracker.modelBreakdown[response.model] || 0) + 1;

        // Update user stats
        const userStats = this.userStats.get(userKey) || {
            totalRequests: 0,
            totalCost: 0,
            averageResponseTime: 0,
            lastRequestTime: new Date(),
        };

        userStats.totalRequests++;
        userStats.totalCost += response.cost?.totalCost || 0;
        userStats.averageResponseTime = (userStats.averageResponseTime + (response.processingTime || 0)) / 2;
        userStats.lastRequestTime = new Date();

        this.userStats.set(userKey, userStats);
    }

    private getDefaultModel(context: ManifestContext): AIModel {
        const defaultModelId = context.userContext?.preferences.defaultModel ||
            context.tenantContext?.settings.defaultModel ||
            'gpt-3.5-turbo';

        return this.aiModels.get(defaultModelId) || this.aiModels.get('gpt-3.5-turbo')!;
    }

    private createCostTracker(userId: string, tenantId?: string): CostTracker {
        const tracker: CostTracker = {
            userId,
            ...(tenantId && { tenantId }),
            period: 'day',
            startTime: new Date(),
            endTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
            totalCost: 0,
            requestCount: 0,
            modelBreakdown: {},
        };

        const key = `${userId}_${tenantId || 'default'}`;
        this.costTrackers.set(key, tracker);
        return tracker;
    }

    private createRateLimiter(key: string): RateLimiter {
        const rateLimiter: RateLimiter = {
            key,
            limit: 1000, // Default daily limit
            window: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
            currentUsage: 0,
            resetTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
            blocked: false,
        };

        this.rateLimiters.set(key, rateLimiter);
        return rateLimiter;
    }

    async validateResponse(response: Response, rules: ValidationRules): Promise<ValidationResult> {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Check max length
        if (rules.maxLength && response.content.length > rules.maxLength) {
            errors.push(`Response exceeds maximum length of ${rules.maxLength} characters`);
        }

        // Check confidence
        if (rules.minConfidence && response.confidence < rules.minConfidence) {
            warnings.push(`Response confidence (${response.confidence}) is below minimum (${rules.minConfidence})`);
        }

        // Check allowed models
        if (rules.allowedModels && !rules.allowedModels.includes(response.model)) {
            errors.push(`Model ${response.model} is not in allowed models list`);
        }

        // Check cost limits
        if (rules.costLimits && response.cost) {
            if (response.cost.totalCost > rules.costLimits.maxCostPerRequest) {
                errors.push(`Response cost (${response.cost.totalCost}) exceeds maximum per request (${rules.costLimits.maxCostPerRequest})`);
            }
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings,
        };
    }

    async auditDecision(decision: Decision): Promise<AuditLog> {
        const validationResult = await this.validateResponse(decision.response, {
            maxLength: 1000,
            minConfidence: 0.8,
            allowedModels: ['gpt-4', 'gpt-3.5-turbo', 'claude-3-opus'],
            costLimits: {
                maxCostPerRequest: 1.0,
                maxCostPerHour: 10.0,
                maxCostPerDay: 100.0,
                maxCostPerMonth: 1000.0,
                currency: 'USD',
            },
        });

        const auditLog: AuditLog = {
            id: `audit_${Date.now()}`,
            decision,
            validationResult,
            timestamp: new Date(),
            governanceResult: decision.governanceResult,
        };

        this.auditLogs.push(auditLog);
        return auditLog;
    }

    async getAuditLogs(userId?: string, tenantId?: string): Promise<AuditLog[]> {
        let logs = this.auditLogs;

        if (userId) {
            logs = logs.filter(log => log.decision.userId === userId);
        }

        if (tenantId) {
            logs = logs.filter(log => log.decision.tenantId === tenantId);
        }

        return logs;
    }

    async getAuditStats(): Promise<Record<string, number>> {
        const total = this.auditLogs.length;
        const valid = this.auditLogs.filter(log => log.validationResult.valid).length;
        const withErrors = this.auditLogs.filter(log => log.validationResult.errors.length > 0).length;
        const withWarnings = this.auditLogs.filter(log => log.validationResult.warnings.length > 0).length;

        return {
            total,
            valid,
            withErrors,
            withWarnings,
            errorRate: total > 0 ? (withErrors / total) * 100 : 0,
        };
    }

    // Model Management
    async addModel(model: AIModel): Promise<void> {
        this.aiModels.set(model.id, model);
    }

    async getModel(modelId: string): Promise<AIModel | undefined> {
        return this.aiModels.get(modelId);
    }

    async getAllModels(): Promise<AIModel[]> {
        return Array.from(this.aiModels.values());
    }

    async removeModel(modelId: string): Promise<boolean> {
        return this.aiModels.delete(modelId);
    }

    // Ollama Model Management
    async getOllamaModels(): Promise<AIModel[]> {
        return Array.from(this.aiModels.values()).filter(model =>
            model.provider === 'Ollama'
        );
    }

    async getCloudModels(): Promise<AIModel[]> {
        return Array.from(this.aiModels.values()).filter(model =>
            model.metadata?.['deploymentType'] === 'cloud'
        );
    }

    async getLocalModels(): Promise<AIModel[]> {
        return Array.from(this.aiModels.values()).filter(model =>
            model.metadata?.['deploymentType'] === 'local'
        );
    }

    async checkOllamaAvailability(): Promise<{ available: boolean; models: string[]; error?: string }> {
        try {
            // This would make an actual HTTP request to Ollama API
            // For now, we'll simulate the check
            const response = await fetch('http://localhost:11434/api/tags', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const installedModels = data.models?.map((m: any) => m.name) || [];
                return {
                    available: true,
                    models: installedModels,
                };
            } else {
                return {
                    available: false,
                    models: [],
                    error: `Ollama service not available: ${response.status}`,
                };
            }
        } catch (error) {
            return {
                available: false,
                models: [],
                error: `Ollama service not running: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    async installOllamaModel(modelId: string): Promise<{ success: boolean; error?: string }> {
        const model = this.aiModels.get(modelId);
        if (!model || model.provider !== 'Ollama') {
            return {
                success: false,
                error: 'Model not found or not an Ollama model',
            };
        }

        try {
            const installationCommand = model.metadata?.['installationCommand'];
            if (!installationCommand) {
                return {
                    success: false,
                    error: 'No installation command available for this model',
                };
            }

            // This would execute the actual installation command
            // For now, we'll simulate the installation
            console.log(`Installing Ollama model: ${installationCommand}`);

            // Simulate installation success
            model.status = 'active';
            this.aiModels.set(modelId, model);

            return {
                success: true,
            };
        } catch (error) {
            return {
                success: false,
                error: `Installation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    async getModelInstallationStatus(modelId: string): Promise<{ installed: boolean; status: string; details?: any }> {
        const model = this.aiModels.get(modelId);
        if (!model) {
            return {
                installed: false,
                status: 'not_found',
            };
        }

        if (model.provider === 'Ollama') {
            const availability = await this.checkOllamaAvailability();
            const isInstalled = availability.models.includes(modelId);

            return {
                installed: isInstalled,
                status: isInstalled ? 'active' : 'not_installed',
                details: {
                    deploymentType: 'local',
                    requiresInstallation: true,
                    installationCommand: model.metadata?.['installationCommand'],
                    modelSize: model.metadata?.['modelSize'],
                    downloadSize: model.metadata?.['downloadSize'],
                },
            };
        } else {
            return {
                installed: true,
                status: model.status,
                details: {
                    deploymentType: 'cloud',
                    requiresInternet: true,
                    apiEndpoint: model.metadata?.['apiEndpoint'],
                },
            };
        }
    }

    // Enhanced Ollama Integration Methods
    async installOllamaModelViaService(modelId: string): Promise<{ success: boolean; error?: string }> {
        const model = this.aiModels.get(modelId);
        if (!model || model.provider !== 'Ollama') {
            return {
                success: false,
                error: 'Model not found or not an Ollama model',
            };
        }

        try {
            const result = await this.ollamaService.installModel(modelId);
            if (result.success) {
                // Update model status
                model.status = 'active';
                this.aiModels.set(modelId, model);
            }
            return result;
        } catch (error) {
            return {
                success: false,
                error: `Installation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    async removeOllamaModelViaService(modelId: string): Promise<{ success: boolean; error?: string }> {
        const model = this.aiModels.get(modelId);
        if (!model || model.provider !== 'Ollama') {
            return {
                success: false,
                error: 'Model not found or not an Ollama model',
            };
        }

        try {
            const result = await this.ollamaService.removeModel(modelId);
            if (result.success) {
                // Update model status
                model.status = 'inactive';
                this.aiModels.set(modelId, model);
            }
            return result;
        } catch (error) {
            return {
                success: false,
                error: `Removal failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
        }
    }

    async getOllamaModelInfo(modelId: string): Promise<any> {
        const model = this.aiModels.get(modelId);
        if (!model || model.provider !== 'Ollama') {
            return null;
        }

        return await this.ollamaService.getModelInfo(modelId);
    }

    async estimateOllamaResponseMetrics(query: Query, modelId: string): Promise<any> {
        const model = this.aiModels.get(modelId);
        if (!model || model.provider !== 'Ollama') {
            return null;
        }

        return await this.ollamaService.estimateResponseMetrics(query, model);
    }

    async *generateStreamResponse(query: Query, context: ManifestContext): AsyncGenerator<string> {
        const model = this.getDefaultModel(context);

        if (model.provider === 'Ollama') {
            const isOllamaAvailable = await this.ollamaService.isAvailable();
            if (!isOllamaAvailable) {
                throw new Error(`Ollama service is not available. Please ensure Ollama is running on localhost:11434`);
            }

            yield* this.ollamaService.generateStreamResponse(query, model);
        } else {
            // Simulate streaming for cloud models
            const response = await this.generateAIResponse(query, context);
            const words = response.content.split(' ');
            for (const word of words) {
                yield word + ' ';
                // Simulate delay
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
    }

    // Content Filter Management
    async addContentFilter(filter: ContentFilter): Promise<void> {
        this.contentFilters.set(filter.id, filter);
    }

    async getContentFilter(filterId: string): Promise<ContentFilter | undefined> {
        return this.contentFilters.get(filterId);
    }

    async getAllContentFilters(): Promise<ContentFilter[]> {
        return Array.from(this.contentFilters.values());
    }

    async removeContentFilter(filterId: string): Promise<boolean> {
        return this.contentFilters.delete(filterId);
    }

    // Cost Tracking
    async getCostTracker(userId: string, tenantId?: string): Promise<CostTracker | undefined> {
        const key = `${userId}_${tenantId || 'default'}`;
        return this.costTrackers.get(key);
    }

    async getAllCostTrackers(): Promise<CostTracker[]> {
        return Array.from(this.costTrackers.values());
    }

    async resetCostTracker(userId: string, tenantId?: string): Promise<void> {
        const key = `${userId}_${tenantId || 'default'}`;
        this.costTrackers.delete(key);
    }

    // Analytics and Reporting
    async getGovernanceAnalytics(_period: string = 'day'): Promise<GovernanceAnalytics> {
        const logs = this.auditLogs;
        const totalRequests = logs.length;
        const totalCost = logs.reduce((sum, log) => sum + (log.decision.response.cost?.totalCost || 0), 0);
        const averageResponseTime = logs.reduce((sum, log) => sum + (log.decision.response.processingTime || 0), 0) / totalRequests;

        const costByModel: Record<string, number> = {};
        const requestsByUser: Record<string, number> = {};
        const requestsByTenant: Record<string, number> = {};

        logs.forEach(log => {
            const model = log.decision.response.model;
            const userId = log.decision.userId || 'unknown';
            const tenantId = log.decision.tenantId || 'unknown';

            costByModel[model] = (costByModel[model] || 0) + (log.decision.response.cost?.totalCost || 0);
            requestsByUser[userId] = (requestsByUser[userId] || 0) + 1;
            requestsByTenant[tenantId] = (requestsByTenant[tenantId] || 0) + 1;
        });

        const contentViolations = logs.filter(log => log.validationResult.errors.some(e => e.includes('content'))).length;
        const rateLimitViolations = logs.filter(log => log.governanceResult.rateLimitInfo && log.governanceResult.rateLimitInfo.currentUsage > log.governanceResult.rateLimitInfo.limit).length;
        const costLimitViolations = logs.filter(log => log.governanceResult.costInfo && log.governanceResult.costInfo.totalCost > 0).length;

        return {
            totalRequests,
            totalCost,
            averageResponseTime,
            errorRate: totalRequests > 0 ? (logs.filter(log => !log.validationResult.valid).length / totalRequests) * 100 : 0,
            costByModel,
            requestsByUser,
            requestsByTenant,
            contentViolations,
            rateLimitViolations,
            costLimitViolations,
        };
    }

    async generateGovernanceReport(period: string = 'day'): Promise<GovernanceReport> {
        const analytics = await this.getGovernanceAnalytics(period);
        const topUsers = Array.from(this.userStats.entries())
            .map(([key, stats]) => ({ userId: key, ...stats }))
            .sort((a, b) => b.totalRequests - a.totalRequests)
            .slice(0, 10);

        const topModels = Object.entries(analytics.costByModel)
            .map(([model, cost]) => ({
                model,
                requestCount: this.auditLogs.filter(log => log.decision.response.model === model).length,
                totalCost: cost,
                averageResponseTime: 0, // Would be calculated from actual data
                errorRate: 0, // Would be calculated from actual data
            }))
            .sort((a, b) => b.totalCost - a.totalCost)
            .slice(0, 5);

        const violations: ViolationReport[] = [
            {
                type: 'content',
                count: analytics.contentViolations,
                users: [],
                details: [],
            },
            {
                type: 'rate_limit',
                count: analytics.rateLimitViolations,
                users: [],
                details: [],
            },
            {
                type: 'cost_limit',
                count: analytics.costLimitViolations,
                users: [],
                details: [],
            },
        ];

        const recommendations: Recommendation[] = [
            {
                type: 'cost_optimization',
                title: 'Consider using GPT-3.5 Turbo for simple queries',
                description: 'GPT-3.5 Turbo is 20x cheaper than GPT-4 for similar performance on simple tasks',
                impact: 'high',
                action: 'Implement model selection logic based on query complexity',
            },
        ];

        return {
            period,
            analytics,
            topUsers,
            topModels,
            violations,
            recommendations,
        };
    }
}
