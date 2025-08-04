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
/**
 * Structured HTTP Error Class
 * Replaces raw Error objects with type-safe error handling
 */
export class HttpError extends Error {
  statusCode;
  code;
  details;
  timestamp;
  requestId;
  constructor(statusCode, message, options = {}) {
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
  toErrorResponse() {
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
  validate() {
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
  static fromError(error, statusCode = 500) {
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
  static badRequest(message, details) {
    const options = { code: 'BAD_REQUEST' };
    if (details !== undefined) options.details = details;
    return new HttpError(400, message, options);
  }
  static unauthorized(message = 'Unauthorized', details) {
    const options = { code: 'UNAUTHORIZED' };
    if (details !== undefined) options.details = details;
    return new HttpError(401, message, options);
  }
  static forbidden(message = 'Forbidden', details) {
    const options = { code: 'FORBIDDEN' };
    if (details !== undefined) options.details = details;
    return new HttpError(403, message, options);
  }
  static notFound(message = 'Resource not found', details) {
    const options = { code: 'NOT_FOUND' };
    if (details !== undefined) options.details = details;
    return new HttpError(404, message, options);
  }
  static conflict(message, details) {
    const options = { code: 'CONFLICT' };
    if (details !== undefined) options.details = details;
    return new HttpError(409, message, options);
  }
  static unprocessableEntity(message, details) {
    const options = { code: 'UNPROCESSABLE_ENTITY' };
    if (details !== undefined) options.details = details;
    return new HttpError(422, message, options);
  }
  static tooManyRequests(message = 'Too many requests', details) {
    const options = { code: 'TOO_MANY_REQUESTS' };
    if (details !== undefined) options.details = details;
    return new HttpError(429, message, options);
  }
  static internalServerError(message = 'Internal server error', details) {
    const options = { code: 'INTERNAL_SERVER_ERROR' };
    if (details !== undefined) options.details = details;
    return new HttpError(500, message, options);
  }
  static notImplemented(message = 'Not implemented', details) {
    const options = { code: 'NOT_IMPLEMENTED' };
    if (details !== undefined) options.details = details;
    return new HttpError(501, message, options);
  }
  static serviceUnavailable(message = 'Service unavailable', details) {
    const options = { code: 'SERVICE_UNAVAILABLE' };
    if (details !== undefined) options.details = details;
    return new HttpError(503, message, options);
  }
}
/**
 * Error Handler Utilities
 * Type-safe error handling functions
 */
export const handleError = (error) => {
  return HttpError.fromError(error);
};
export const isHttpError = (error) => {
  return error instanceof HttpError;
};
export const validateErrorResponse = (data) => {
  return ErrorResponseSchema.parse(data);
};
/**
 * Async Error Wrapper
 * Safely wraps async functions with error handling
 */
export const withErrorHandling = (fn) => {
  return async (...args) => {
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
export const createErrorResponse = (error, requestId) => {
  return {
    success: false,
    error: error.message,
    code: error.code,
    details: error.details,
    timestamp: error.timestamp,
    requestId: requestId ?? error.requestId,
  };
};
//# sourceMappingURL=HttpError.js.map
