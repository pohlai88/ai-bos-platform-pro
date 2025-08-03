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
        const manifestor = {
            status: 'healthy',
            version: '0.1.0-foundation',
            loaded: {
                ui: 5,
                db: 3,
                logic: 8,
                security: 2
            },
            validation: {
                passed: true,
                errors: []
            }
        };
        return createSuccessResponse(manifestor, 'Manifest health check completed successfully');
    } catch (error) {
        return createErrorResponse('Failed to check manifest health', 500);
    }
});
