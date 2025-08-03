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
        const permissions = [
            {
                id: 'read',
                name: 'Read Access',
                description: 'Basic read access to application resources',
                scope: ['ui', 'db', 'logic']
            },
            {
                id: 'write',
                name: 'Write Access',
                description: 'Basic write access to application resources',
                scope: ['ui', 'db', 'logic']
            },
            {
                id: 'admin',
                name: 'Admin Access',
                description: 'Full administrative access to all resources',
                scope: ['ui', 'db', 'logic', 'security', 'admin']
            }
        ];
        return createSuccessResponse({ permissions }, 'Manifest permissions retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch manifest permissions', 500);
    }
});
