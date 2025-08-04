/**
 * 🚨 HTTP ERROR HANDLERS
 *
 * Structured HTTP error responses for middleware
 * Prevents generic Error objects and ensures proper status codes
 */

/**
 * Structured HTTP error class
 * Ensures proper status codes and error handling
 */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/**
 * Common HTTP error constructors
 */
export class BadRequestError extends HttpError {
  constructor(message: string = 'Bad Request') {
    super(400, message);
    this.name = 'BadRequestError';
  }
}

export class UnauthorizedError extends HttpError {
  constructor(message: string = 'Unauthorized') {
    super(401, message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends HttpError {
  constructor(message: string = 'Forbidden') {
    super(403, message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends HttpError {
  constructor(message: string = 'Not Found') {
    super(404, message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends HttpError {
  constructor(message: string = 'Conflict') {
    super(409, message);
    this.name = 'ConflictError';
  }
}

export class TooManyRequestsError extends HttpError {
  constructor(message: string = 'Too Many Requests') {
    super(429, message);
    this.name = 'TooManyRequestsError';
  }
}

export class InternalServerError extends HttpError {
  constructor(message: string = 'Internal Server Error') {
    super(500, message);
    this.name = 'InternalServerError';
  }
}

/**
 * Error handler utility
 * Converts errors to proper HTTP responses
 */
export function handleError(error: unknown): { status: number; message: string } {
  if (error instanceof HttpError) {
    return {
      status: error.status,
      message: error.message,
    };
  }

  if (error instanceof Error) {
    return {
      status: 500,
      message: error.message,
    };
  }

  return {
    status: 500,
    message: 'Unknown error occurred',
  };
}

/**
 * Error response helper
 * Creates consistent error response structure
 */
export function createErrorResponse(): void {
  const { status, message } = handleError(error);
  return {
    status: 'error' as const,
    error: message,
    timestamp: new Date().toISOString(),
  };
}
