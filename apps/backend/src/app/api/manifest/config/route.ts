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
        const config = {
            environment: 'development',
            logging: {
                level: 'info',
                format: 'json'
            },
            security: {
                enabled: true
            },
            features: {
                foundation: {
                    enabled: true,
                    version: '1.0.0'
                }
            }
        };
        return createSuccessResponse(config, 'Manifest configuration retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch manifest configuration', 500);
    }
});
