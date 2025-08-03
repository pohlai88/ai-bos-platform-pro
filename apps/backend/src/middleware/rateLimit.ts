import { NextRequest, NextResponse } from 'next/server';

interface RateLimitConfig {
    windowMs: number;
    maxRequests: number;
    keyGenerator?: (req: NextRequest) => string;
}

interface RateLimitStore {
    [key: string]: {
        count: number;
        resetTime: number;
    };
}

// In-memory store (in production, use Redis or similar)
const rateLimitStore: RateLimitStore = {};

export function createRateLimiter(config: RateLimitConfig) {
    return function (handler: (req: NextRequest) => Promise<NextResponse>) {
        return async (request: NextRequest): Promise<NextResponse> => {
            const key = config.keyGenerator
                ? config.keyGenerator(request)
                : request.ip ?? 'unknown';

            const now = Date.now();

            // Clean up expired entries
            if (rateLimitStore[key] && rateLimitStore[key].resetTime < now) {
                delete rateLimitStore[key];
            }

            // Initialize or get current rate limit data
            if (!rateLimitStore[key]) {
                rateLimitStore[key] = {
                    count: 0,
                    resetTime: now + config.windowMs
                };
            }

            // Check if rate limit exceeded
            if (rateLimitStore[key].count >= config.maxRequests) {
                return NextResponse.json({
                    status: 'error',
                    message: 'Rate limit exceeded',
                    retryAfter: Math.ceil((rateLimitStore[key].resetTime - now) / 1000)
                }, {
                    status: 429,
                    headers: {
                        'Retry-After': Math.ceil((rateLimitStore[key].resetTime - now) / 1000).toString(),
                        'X-RateLimit-Limit': config.maxRequests.toString(),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': rateLimitStore[key].resetTime.toString()
                    }
                });
            }

            // Increment counter
            rateLimitStore[key].count++;

            // Add rate limit headers
            const response = await handler(request);
            response.headers.set('X-RateLimit-Limit', config.maxRequests.toString());
            response.headers.set('X-RateLimit-Remaining', (config.maxRequests - rateLimitStore[key].count).toString());
            response.headers.set('X-RateLimit-Reset', rateLimitStore[key].resetTime.toString());

            return response;
        };
    };
}

// Predefined rate limiters
export const standardRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100,
    keyGenerator: (req) => req.ip ?? 'unknown'
});

export const strictRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10,
    keyGenerator: (req) => req.ip ?? 'unknown'
});

export const aiRateLimit = createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30,
    keyGenerator: (req) => req.ip ?? 'unknown'
});
