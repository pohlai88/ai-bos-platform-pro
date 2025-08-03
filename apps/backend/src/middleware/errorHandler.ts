import { NextRequest, NextResponse } from 'next/server';

export function withErrorHandler(
    handler: (req: NextRequest) => Promise<NextResponse>
) {
    return async (req: NextRequest) => {
        try {
            return await handler(req);
        } catch (err) {
            console.error('API Error:', err);

            // Determine appropriate status code
            let statusCode = 500;
            let message = 'Internal server error';

            if (err instanceof Error) {
                message = err.message;

                // Map common errors to appropriate status codes
                if (message.includes('not found') || message.includes('404')) {
                    statusCode = 404;
                } else if (message.includes('unauthorized') || message.includes('401')) {
                    statusCode = 401;
                } else if (message.includes('forbidden') || message.includes('403')) {
                    statusCode = 403;
                } else if (message.includes('validation') || message.includes('400')) {
                    statusCode = 400;
                }
            }

            return NextResponse.json(
                {
                    status: 'error',
                    message,
                    timestamp: new Date().toISOString(),
                    path: req.nextUrl.pathname,
                    method: req.method,
                },
                { status: statusCode }
            );
        }
    };
}

// Enhanced error handler with logging
export function withDetailedErrorHandler(
    handler: (req: NextRequest) => Promise<NextResponse>
) {
    return async (req: NextRequest) => {
        const startTime = Date.now();

        try {
            const response = await handler(req);

            // Log successful requests
            console.log(`✅ ${req.method} ${req.nextUrl.pathname} - ${response.status} (${Date.now() - startTime}ms)`);

            return response;
        } catch (err) {
            const duration = Date.now() - startTime;

            // Log detailed error information
            console.error(`❌ ${req.method} ${req.nextUrl.pathname} - Error after ${duration}ms:`, {
                error: err instanceof Error ? err.message : String(err),
                stack: err instanceof Error ? err.stack : undefined,
                userAgent: req.headers.get('user-agent'),
                ip: req.ip || req.headers.get('x-forwarded-for'),
                timestamp: new Date().toISOString()
            });

            let statusCode = 500;
            let message = 'Internal server error';

            if (err instanceof Error) {
                message = err.message;

                // Enhanced error mapping
                if (message.includes('not found') || message.includes('404')) {
                    statusCode = 404;
                } else if (message.includes('unauthorized') || message.includes('401')) {
                    statusCode = 401;
                } else if (message.includes('forbidden') || message.includes('403')) {
                    statusCode = 403;
                } else if (message.includes('validation') || message.includes('400')) {
                    statusCode = 400;
                } else if (message.includes('timeout') || message.includes('408')) {
                    statusCode = 408;
                } else if (message.includes('conflict') || message.includes('409')) {
                    statusCode = 409;
                }
            }

            return NextResponse.json(
                {
                    status: 'error',
                    message,
                    timestamp: new Date().toISOString(),
                    path: req.nextUrl.pathname,
                    method: req.method,
                    duration: `${duration}ms`,
                    ...(process.env['NODE_ENV'] === 'development' && {
                        stack: err instanceof Error ? err.stack : undefined
                    })
                },
                { status: statusCode }
            );
        }
    };
}
