import { NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../middleware/auth';
import { standardRateLimit } from '../../../middleware/rateLimit';
import { cors } from '../../../middleware/cors';
import { createSuccessResponse } from '../../../lib/validation';
import { withDetailedErrorHandler } from '../../../middleware/errorHandler';

// Mock manifestor health check (will be replaced with actual Manifestor integration)
async function checkManifestorHealth() {
    try {
        // Phase 1: Mock implementation
        // Phase 2: Will integrate with actual Manifestor core
        const mockConfig = {
            environment: 'development',
            features: {
                auth: true,
                ai: true,
                manifestor: true
            },
            version: '0.1.0-foundation'
        };

        return {
            loaded: !!mockConfig,
            keys: Object.keys(mockConfig),
            status: 'healthy',
            config: mockConfig
        };
    } catch (error) {
        return {
            loaded: false,
            error: error instanceof Error ? error.message : 'Unknown error',
            status: 'unhealthy',
        };
    }
}

const withMiddleware = (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireAuth(withDetailedErrorHandler(handler))));
};

export const GET = withMiddleware(async (_request: AuthenticatedRequest) => {
    const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
            external: Math.round(process.memoryUsage().external / 1024 / 1024),
            unit: 'MB'
        },
        manifestor: await checkManifestorHealth(),
        version: '0.1.0-foundation',
        phase: 'Phase 1: Foundation Complete',
        environment: process.env['NODE_ENV'] ?? 'development'
    };

    return createSuccessResponse(health, 'Health check successful');
});
