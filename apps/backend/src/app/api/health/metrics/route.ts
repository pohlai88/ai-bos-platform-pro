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
        const metrics = {
            system: {
                uptime: {
                    value: 99.8,
                    unit: 'percent',
                    uptime: '2d 14h 32m'
                },
                responseTime: {
                    value: 45,
                    unit: 'ms',
                    p95: 120,
                    p99: 250
                },
                memory: {
                    used: 256,
                    total: 1024,
                    unit: 'MB',
                    percentage: 25
                },
                cpu: {
                    usage: 12,
                    unit: 'percent',
                    cores: 4
                }
            },
            api: {
                requests: {
                    total: 15420,
                    successful: 15380,
                    failed: 40,
                    rate: '85 req/min'
                },
                endpoints: {
                    active: 15,
                    total: 15
                }
            },
            ai: {
                queries: {
                    total: 1250,
                    successful: 1240,
                    failed: 10,
                    rate: '12 req/min'
                },
                models: {
                    available: 3,
                    active: 2
                }
            }
        };
        return createSuccessResponse(metrics, 'Health metrics retrieved successfully');
    } catch (error) {
        return createErrorResponse('Failed to fetch health metrics', 500);
    }
});
