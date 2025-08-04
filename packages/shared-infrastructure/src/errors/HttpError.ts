import { z } from 'zod';

/**
 * HTTP Error Schema
 * Validates error structure for type safety
 */
export const HttpErrorSchema = z.object({
  statusCode: z.number().int().min(100).max(599),
  message: z.string().min(1, 'Message cannot be empty'),
  code: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.string().datetime({ offset: true }),
  requestId: z.string().uuid().optional(),
});

export type HttpErrorData = z.infer<typeof HttpErrorSchema>;

/**
 * Error Response Schema
 */
export const ErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.string().min(1, 'Error message cannot be empty'),
  code: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.string().datetime({ offset: true }),
  requestId: z.string().uuid().optional(),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

/**
 * Structured HTTP Error Class
 * Replaces raw Error objects with type-safe error handling
 */
export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly code: string | undefined;
  public readonly details: Record<string, unknown> | undefined;
  public readonly timestamp: string;
  public readonly requestId: string | undefined;

  constructor(
    statusCode: number,
    message: string,
    options: {
      code?: string;
      details?: Record<string, unknown>;
      requestId?: string;
    } = {}
  ) {
    super(message);

    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = options.code;
    this.details = options.details;
    this.timestamp = new Date().toISOString();
    this.requestId = options.requestId;

    // Ensure proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, HttpError.prototype);
  }

  /**
   * Convert to standardized error response
   */
  public toErrorResponse(): ErrorResponse {
    return {
      success: false,
      error: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp,
      requestId: this.requestId,
    };
  }

  /**
   * Validate error structure
   */
  public validate(): HttpErrorData {
    return HttpErrorSchema.parse({
      statusCode: this.statusCode,
      message: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp,
      requestId: this.requestId,
    });
  }

  /**
   * Create from unknown error
   */
  public static fromError(error: unknown, statusCode = 500): HttpError {
    if (error instanceof HttpError) {
      return error;
    }

    if (error instanceof Error) {
      return new HttpError(statusCode, error.message, {
        code: error.name,
        details: { originalError: error.stack },
      });
    }

    if (typeof error === 'string') {
      return new HttpError(statusCode, error);
    }

    return new HttpError(statusCode, 'Unknown error occurred', {
      details: { originalError: error },
    });
  }

  /**
   * Common HTTP error constructors
   */
  public static badRequest(message: string, details?: Record<string, unknown>): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = { code: 'BAD_REQUEST' };
    if (details !== undefined) options.details = details;
    return new HttpError(400, message, options);
  }

  public static unauthorized(
    message = 'Unauthorized',
    details?: Record<string, unknown>
  ): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = { code: 'UNAUTHORIZED' };
    if (details !== undefined) options.details = details;
    return new HttpError(401, message, options);
  }

  public static forbidden(message = 'Forbidden', details?: Record<string, unknown>): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = { code: 'FORBIDDEN' };
    if (details !== undefined) options.details = details;
    return new HttpError(403, message, options);
  }

  public static notFound(
    message = 'Resource not found',
    details?: Record<string, unknown>
  ): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = { code: 'NOT_FOUND' };
    if (details !== undefined) options.details = details;
    return new HttpError(404, message, options);
  }

  public static conflict(message: string, details?: Record<string, unknown>): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = { code: 'CONFLICT' };
    if (details !== undefined) options.details = details;
    return new HttpError(409, message, options);
  }

  public static unprocessableEntity(message: string, details?: Record<string, unknown>): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = {
      code: 'UNPROCESSABLE_ENTITY',
    };
    if (details !== undefined) options.details = details;
    return new HttpError(422, message, options);
  }

  public static tooManyRequests(
    message = 'Too many requests',
    details?: Record<string, unknown>
  ): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = {
      code: 'TOO_MANY_REQUESTS',
    };
    if (details !== undefined) options.details = details;
    return new HttpError(429, message, options);
  }

  public static internalServerError(
    message = 'Internal server error',
    details?: Record<string, unknown>
  ): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = {
      code: 'INTERNAL_SERVER_ERROR',
    };
    if (details !== undefined) options.details = details;
    return new HttpError(500, message, options);
  }

  public static notImplemented(
    message = 'Not implemented',
    details?: Record<string, unknown>
  ): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = {
      code: 'NOT_IMPLEMENTED',
    };
    if (details !== undefined) options.details = details;
    return new HttpError(501, message, options);
  }

  public static serviceUnavailable(
    message = 'Service unavailable',
    details?: Record<string, unknown>
  ): HttpError {
    const options: { code: string; details?: Record<string, unknown> } = {
      code: 'SERVICE_UNAVAILABLE',
    };
    if (details !== undefined) options.details = details;
    return new HttpError(503, message, options);
  }
}

/**
 * Error Handler Utilities
 * Type-safe error handling functions
 */
export const handleError = (error: unknown): HttpError => {
  return HttpError.fromError(error);
};

export const isHttpError = (error: unknown): error is HttpError => {
  return error instanceof HttpError;
};

export const validateErrorResponse = (data: unknown): ErrorResponse => {
  return ErrorResponseSchema.parse(data);
};

/**
 * Async Error Wrapper
 * Safely wraps async functions with error handling
 */
export const withErrorHandling = <T extends unknown[], R>(fn: (...args: T) => Promise<R>) => {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args);
    } catch (error) {
      throw HttpError.fromError(error);
    }
  };
};

/**
 * Error Response Builder
 * Type-safe error response creation
 */
export const createErrorResponse = (error: HttpError, requestId?: string): ErrorResponse => {
  return {
    success: false,
    error: error.message,
    code: error.code,
    details: error.details,
    timestamp: error.timestamp,
    requestId: requestId ?? error.requestId,
  };
};
