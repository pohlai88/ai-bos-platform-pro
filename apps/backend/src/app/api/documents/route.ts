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
        const documents = [
            {
                id: 'doc-1',
                title: 'Sample Document 1',
                status: 'active',
                createdAt: new Date().toISOString()
            },
            {
                id: 'doc-2',
                title: 'Sample Document 2',
                status: 'archived',
                createdAt: new Date().toISOString()
            }
        ];
        return createSuccessResponse({ documents }, 'Documents retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch documents', 500);
    }
});

export async function POST() {
    return NextResponse.json({
        status: 'documents',
        action: 'create-document',
        timestamp: new Date().toISOString(),
        message: 'Document creation endpoint - Phase 1 implementation'
    });
}
