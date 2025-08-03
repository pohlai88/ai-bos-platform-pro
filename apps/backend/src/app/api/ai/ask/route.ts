import { NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../../middleware/auth';
import { aiRateLimit } from '../../../../middleware/rateLimit';
import { cors } from '../../../../middleware/cors';
import { validateRequest, aiQuerySchema, createSuccessResponse, createErrorResponse } from '../../../../lib/validation';

// Apply middleware chain
const withMiddleware = (handler: (req: AuthenticatedRequest, data?: any) => Promise<NextResponse>) => {
    return cors(aiRateLimit(requireAuth(handler)));
};

export const POST = withMiddleware(validateRequest(aiQuerySchema)(async (request: AuthenticatedRequest, data: any) => {
    try {
        // Import AI Governor dynamically to avoid build issues
        const { AIGovernor } = await import('@ai-bos/ai-governor');
        const aiGovernor = new AIGovernor();
        
        // Create query object
        const query = {
            id: `query_${Date.now()}`,
            text: data.query,
            userId: request.user?.id || 'anonymous',
            tenantId: request.user?.tenantId || 'default'
        };
        
        // Create context with user and tenant information
        const context = {
            permissions: ['ai_access'],
            features: ['ai_governance'],
            config: {},
            userContext: {
                userId: request.user?.id || 'anonymous',
                roles: request.user?.roles || ['user'],
                permissions: request.user?.permissions || ['ai_access'],
                preferences: {
                    defaultModel: data.model || 'llama2', // Use Ollama by default
                    maxResponseLength: data.maxLength || 1000,
                    contentFiltering: data.contentFiltering !== false,
                    costAlerts: true
                },
                usageStats: {
                    totalRequests: 0,
                    totalCost: 0,
                    averageResponseTime: 0,
                    lastRequestTime: new Date()
                }
            },
            ...(request.user?.tenantId && {
                tenantContext: {
                    tenantId: request.user.tenantId,
                    plan: 'pro', // Default to pro plan for Ollama access
                    limits: {
                        maxRequestsPerDay: 10000,
                        maxCostPerDay: 200,
                        maxUsers: 100,
                        maxModels: 10
                    },
                    features: ['ai_governance', 'ollama_models'],
                    settings: {
                        defaultModel: 'llama2',
                        contentFiltering: true,
                        costTracking: true,
                        auditLogging: true
                    }
                }
            })
        };
        
        // Process query with AI Governor (will use Ollama if available)
        const response = await aiGovernor.processQuery(query, context);
        
        return createSuccessResponse({
            query: data.query,
            response: response.content,
            model: response.model,
            confidence: response.confidence,
            processingTime: response.processingTime,
            cost: response.cost,
            tokensUsed: response.tokensUsed,
            manifest: {
                context: 'ai-governor',
                permissions: ['read', 'query'],
                validation: 'passed',
                modelProvider: response.metadata?.['provider'] || 'unknown',
                deploymentType: response.metadata?.['deploymentType'] || 'unknown'
            }
        }, 'AI query processed successfully with live Ollama integration');
    } catch (error) {
        console.error('AI query processing error:', error);
        return createErrorResponse(
            `Failed to process AI query: ${error instanceof Error ? error.message : 'Unknown error'}`, 
            500
        );
    }
}));
