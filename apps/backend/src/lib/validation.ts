import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';

// Common validation schemas
export const userCreateSchema = z.object({
    email: z.string().email('Invalid email address'),
    name: z.string().min(2, 'Name must be at least 2 characters'),
    role: z.enum(['admin', 'user', 'manager']).optional().default('user'),
    tenantId: z.string().optional()
});

export const userUpdateSchema = z.object({
    email: z.string().email('Invalid email address').optional(),
    name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    role: z.enum(['admin', 'user', 'manager']).optional(),
    status: z.enum(['active', 'inactive', 'suspended']).optional()
});

export const aiQuerySchema = z.object({
    query: z.string().min(1, 'Query cannot be empty'),
    model: z.string().optional(),
    maxTokens: z.number().min(1).max(8192).optional(),
    temperature: z.number().min(0).max(2).optional()
});

export const paginationSchema = z.object({
    page: z.number().min(1).optional().default(1),
    limit: z.number().min(1).max(100).optional().default(10),
    search: z.string().optional()
});

// Validation middleware
export function validateRequest<T>(schema: z.ZodSchema<T>) {
    return function (handler: (req: NextRequest, data: T) => Promise<NextResponse>) {
        return async (request: NextRequest): Promise<NextResponse> => {
            try {
                let data: T;

                if (request.method === 'GET') {
                    // Parse query parameters
                    const url = new URL(request.url);
                    const params = Object.fromEntries(url.searchParams.entries());

                    // Convert string values to appropriate types for validation
                    const processedParams = Object.fromEntries(
                        Object.entries(params).map(([key, value]) => {
                            // Handle numeric parameters
                            if (key === 'page' || key === 'limit' || key === 'maxTokens' || key === 'temperature') {
                                return [key, parseInt(value, 10) || value];
                            }
                            return [key, value];
                        })
                    );

                    data = schema.parse(processedParams);
                } else {
                    // Parse request body
                    const body = await request.json();
                    data = schema.parse(body);
                }

                return handler(request, data);
            } catch (error) {
                if (error instanceof z.ZodError) {
                    return NextResponse.json({
                        status: 'error',
                        message: 'Validation failed',
                        errors: error.issues.map(err => ({
                            field: err.path.join('.'),
                            message: err.message,
                            code: err.code
                        })),
                        timestamp: new Date().toISOString()
                    }, { status: 400 });
                }

                return NextResponse.json({
                    status: 'error',
                    message: 'Invalid request format',
                    timestamp: new Date().toISOString()
                }, { status: 400 });
            }
        };
    };
}

// Enhanced validation with custom error messages
export function validateRequestWithCustomErrors<T>(
    schema: z.ZodSchema<T>,
    customErrors?: Record<string, string>
) {
    return function (handler: (req: NextRequest, data: T) => Promise<NextResponse>) {
        return async (request: NextRequest): Promise<NextResponse> => {
            try {
                let data: T;

                if (request.method === 'GET') {
                    const url = new URL(request.url);
                    const params = Object.fromEntries(url.searchParams.entries());

                    const processedParams = Object.fromEntries(
                        Object.entries(params).map(([key, value]) => {
                            if (key === 'page' || key === 'limit' || key === 'maxTokens' || key === 'temperature') {
                                return [key, parseInt(value, 10) || value];
                            }
                            return [key, value];
                        })
                    );

                    data = schema.parse(processedParams);
                } else {
                    const body = await request.json();
                    data = schema.parse(body);
                }

                return handler(request, data);
            } catch (error) {
                if (error instanceof z.ZodError) {
                    const errors = error.issues.map(err => {
                        const field = err.path.join('.');
                        const customMessage = customErrors?.[field];

                        return {
                            field,
                            message: customMessage || err.message,
                            code: err.code
                        };
                    });

                    return NextResponse.json({
                        status: 'error',
                        message: 'Validation failed',
                        errors,
                        timestamp: new Date().toISOString()
                    }, { status: 400 });
                }

                return NextResponse.json({
                    status: 'error',
                    message: 'Invalid request format',
                    timestamp: new Date().toISOString()
                }, { status: 400 });
            }
        };
    };
}

// Helper function to create standardized error responses
export function createErrorResponse(message: string, status: number = 500, details?: any) {
    return NextResponse.json({
        status: 'error',
        message,
        timestamp: new Date().toISOString(),
        ...(details && { details })
    }, { status });
}

// Helper function to create standardized success responses
export function createSuccessResponse(data: any, message?: string) {
    return NextResponse.json({
        status: 'success',
        data,
        ...(message && { message }),
        timestamp: new Date().toISOString()
    });
}
