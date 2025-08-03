import { NextRequest, NextResponse } from 'next/server';

interface CorsConfig {
    origin?: string | string[];
    methods?: string[];
    allowedHeaders?: string[];
    credentials?: boolean;
}

const defaultConfig: CorsConfig = {
    origin: process.env['CORS_ORIGIN']?.split(',') ?? ['http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true
};

export function createCorsMiddleware(config: CorsConfig = {}) {
    const corsConfig = { ...defaultConfig, ...config };

    return function (handler: (req: NextRequest) => Promise<NextResponse>) {
        return async (request: NextRequest): Promise<NextResponse> => {
            const origin = request.headers.get('origin');

            // Handle preflight requests
            if (request.method === 'OPTIONS') {
                const response = new NextResponse(null, { status: 200 });

                // Set CORS headers
                if (origin && isOriginAllowed(origin, corsConfig.origin)) {
                    response.headers.set('Access-Control-Allow-Origin', origin);
                }

                response.headers.set('Access-Control-Allow-Methods', corsConfig.methods?.join(',') ?? '');
                response.headers.set('Access-Control-Allow-Headers', corsConfig.allowedHeaders?.join(',') ?? '');

                if (corsConfig.credentials) {
                    response.headers.set('Access-Control-Allow-Credentials', 'true');
                }

                return response;
            }

            // Handle actual requests
            const response = await handler(request);

            // Set CORS headers for actual requests
            if (origin && isOriginAllowed(origin, corsConfig.origin)) {
                response.headers.set('Access-Control-Allow-Origin', origin);
            }

            if (corsConfig.credentials) {
                response.headers.set('Access-Control-Allow-Credentials', 'true');
            }

            return response;
        };
    };
}

function isOriginAllowed(origin: string, allowedOrigins?: string | string[]): boolean {
    if (!allowedOrigins) return true;

    if (typeof allowedOrigins === 'string') {
        return allowedOrigins === '*' || allowedOrigins === origin;
    }

    return allowedOrigins.includes('*') || allowedOrigins.includes(origin);
}

// Predefined CORS middleware
export const cors = createCorsMiddleware();
