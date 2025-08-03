import { NextRequest, NextResponse } from 'next/server';
import { TokenService } from '@ai-bos/auth-agent';

// Initialize token service with config
const tokenService = new TokenService({
    secret: process.env['JWT_SECRET'] ?? 'default-secret-change-in-production',
    expiresIn: '1h',
    refreshSecret: process.env['REFRESH_TOKEN_SECRET'] ?? 'default-refresh-secret',
    refreshExpiresIn: '7d'
});

export interface AuthenticatedRequest extends NextRequest {
    user?: {
        id: string;
        email: string;
        roles: string[];
        permissions: string[];
        tenantId?: string;
    };
}

export async function authenticateRequest(request: NextRequest): Promise<AuthenticatedRequest | NextResponse> {
    try {
        const authHeader = request.headers.get('authorization');

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json(
                { status: 'error', message: 'Missing or invalid authorization header' },
                { status: 401 }
            );
        }

        const token = authHeader.substring(7);
        const result = await tokenService.verifyToken(token);

        if (!result.success || !result.user) {
            return NextResponse.json(
                { status: 'error', message: 'Invalid or expired token' },
                { status: 401 }
            );
        }

        // Add user to request
        const authenticatedRequest = request as AuthenticatedRequest;
        authenticatedRequest.user = result.user;

        return authenticatedRequest;
    } catch (error) {
        return NextResponse.json(
            { status: 'error', message: 'Authentication failed' },
            { status: 401 }
        );
    }
}

export function requireAuth(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
    return async (request: NextRequest): Promise<NextResponse> => {
        const authResult = await authenticateRequest(request);

        if (authResult instanceof NextResponse) {
            return authResult; // Error response
        }

        return handler(authResult);
    };
}

export function requireRole(role: string) {
    return function (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
        return async (request: NextRequest): Promise<NextResponse> => {
            const authResult = await authenticateRequest(request);

            if (authResult instanceof NextResponse) {
                return authResult; // Error response
            }

            if (!authResult.user?.roles.includes(role)) {
                return NextResponse.json(
                    { status: 'error', message: 'Insufficient permissions' },
                    { status: 403 }
                );
            }

            return handler(authResult);
        };
    };
}
