import { NextResponse } from 'next/server';
import { requireRole, AuthenticatedRequest } from '../../../../middleware/auth';
import { standardRateLimit } from '../../../../middleware/rateLimit';
import { cors } from '../../../../middleware/cors';
import { validateRequest, userCreateSchema, paginationSchema, createSuccessResponse, createErrorResponse } from '../../../../lib/validation';

// Apply middleware chain
const withMiddleware = (handler: (req: AuthenticatedRequest, data?: any) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireRole('admin')(handler)));
};

export const GET = withMiddleware(validateRequest(paginationSchema)(async (_request: AuthenticatedRequest, data: any) => {
    try {
        // Phase 1: Mock user data
        // Phase 2: Will integrate with auth-agent and database
        const mockUsers = [
            {
                id: 'user-1',
                email: 'admin@aibos.com',
                name: 'Admin User',
                role: 'admin',
                status: 'active',
                createdAt: new Date().toISOString()
            },
            {
                id: 'user-2',
                email: 'user@aibos.com',
                name: 'Regular User',
                role: 'user',
                status: 'active',
                createdAt: new Date().toISOString()
            }
        ];

        return createSuccessResponse({
            users: mockUsers,
            pagination: {
                page: data.page,
                limit: data.limit,
                total: mockUsers.length
            }
        }, 'Users retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch users', 500);
    }
}));

export const POST = withMiddleware(validateRequest(userCreateSchema)(async (_request: AuthenticatedRequest, data: any) => {
    try {
        // Phase 1: Mock user creation
        // Phase 2: Will implement actual user creation with auth-agent
        const newUser = {
            id: `user-${Date.now()}`,
            email: data.email,
            name: data.name,
            role: data.role,
            status: 'active',
            createdAt: new Date().toISOString()
        };

        return createSuccessResponse(newUser, 'User created successfully');
    } catch (error) {
        return createErrorResponse('Failed to create user', 500);
    }
}));
