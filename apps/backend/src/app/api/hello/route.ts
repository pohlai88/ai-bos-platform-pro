import { NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../middleware/auth';
import { standardRateLimit } from '../../../middleware/rateLimit';
import { cors } from '../../../middleware/cors';
import { createSuccessResponse, createErrorResponse } from '../../../lib/validation';

const withMiddleware = (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireAuth(handler)));
};

export const GET = withMiddleware(async (_request: AuthenticatedRequest) => {
    try {
        const hello = {
            message: 'Hello from AI-BOS!',
            phase: 'Phase 1: Foundation Complete',
            features: {
                manifestor: 'ready',
                auth: 'implemented',
                ai: 'implemented'
            }
        };
        return createSuccessResponse(hello, 'Welcome to AI-BOS API');
    } catch (error) {
        return createErrorResponse('Failed to process hello request', 500);
    }
});
