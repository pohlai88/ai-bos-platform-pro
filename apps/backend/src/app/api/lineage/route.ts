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
        const lineage = [
            {
                id: 'lineage-1',
                source: 'doc-1',
                target: 'doc-2',
                type: 'reference',
                createdAt: new Date().toISOString()
            }
        ];
        return createSuccessResponse({ lineage }, 'Lineage data retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch lineage data', 500);
    }
});
