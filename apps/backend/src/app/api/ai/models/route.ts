import { NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../../middleware/auth';
import { standardRateLimit } from '../../../../middleware/rateLimit';
import { cors } from '../../../../middleware/cors';
import { createSuccessResponse, createErrorResponse } from '../../../../lib/validation';

const withMiddleware = (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireAuth(handler)));
};

export const GET = withMiddleware(async (_request: AuthenticatedRequest) => {
    try {
        const models = [
            {
                id: 'gpt-4',
                name: 'GPT-4',
                provider: 'openai',
                status: 'available',
                version: 'latest',
                capabilities: ['text-generation', 'reasoning', 'code-generation'],
                maxTokens: 8192,
                costPerToken: 0.00003
            },
            {
                id: 'claude-3-opus',
                name: 'Claude 3 Opus',
                provider: 'anthropic',
                status: 'available',
                version: 'latest',
                capabilities: ['text-generation', 'analysis', 'vision'],
                maxTokens: 200000,
                costPerToken: 0.000015
            },
            {
                id: 'llama2-70b',
                name: 'Llama 2 70B',
                provider: 'ollama',
                status: 'available',
                version: 'latest',
                capabilities: ['text-generation', 'reasoning'],
                maxTokens: 4096,
                costPerToken: 0.000001
            }
        ];
        return createSuccessResponse({
            models,
            total: models.length,
            providers: ['openai', 'anthropic', 'ollama']
        }, 'AI models retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch models', 500);
    }
});
