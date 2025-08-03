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
        const database = {
            status: 'connected',
            type: 'supabase',
            tables: [],
            schema: {
                version: '0.1.0-foundation',
                status: 'initialized'
            }
        };
        return createSuccessResponse({ database }, 'AI database status retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch AI database status', 500);
    }
});
