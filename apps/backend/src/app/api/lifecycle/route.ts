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
        const lifecycle = {
            status: 'running',
            startedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
            uptime: '1h 0m',
            phase: 'foundation',
            version: '0.1.0-foundation'
        };
        return createSuccessResponse(lifecycle, 'Lifecycle status retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch lifecycle status', 500);
    }
});
