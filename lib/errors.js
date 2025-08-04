"use strict";
/**
 * 🚨 HTTP ERROR HANDLERS
 *
 * Structured HTTP error responses for middleware
 * Prevents generic Error objects and ensures proper status codes
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.InternalServerError = exports.TooManyRequestsError = exports.ConflictError = exports.NotFoundError = exports.ForbiddenError = exports.UnauthorizedError = exports.BadRequestError = exports.HttpError = void 0;
exports.handleError = handleError;
exports.createErrorResponse = createErrorResponse;
/**
 * Structured HTTP error class
 * Ensures proper status codes and error handling
 */
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
        this.name = 'HttpError';
    }
}
exports.HttpError = HttpError;
/**
 * Common HTTP error constructors
 */
class BadRequestError extends HttpError {
    constructor(message = 'Bad Request') {
        super(400, message);
        this.name = 'BadRequestError';
    }
}
exports.BadRequestError = BadRequestError;
class UnauthorizedError extends HttpError {
    constructor(message = 'Unauthorized') {
        super(401, message);
        this.name = 'UnauthorizedError';
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends HttpError {
    constructor(message = 'Forbidden') {
        super(403, message);
        this.name = 'ForbiddenError';
    }
}
exports.ForbiddenError = ForbiddenError;
class NotFoundError extends HttpError {
    constructor(message = 'Not Found') {
        super(404, message);
        this.name = 'NotFoundError';
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends HttpError {
    constructor(message = 'Conflict') {
        super(409, message);
        this.name = 'ConflictError';
    }
}
exports.ConflictError = ConflictError;
class TooManyRequestsError extends HttpError {
    constructor(message = 'Too Many Requests') {
        super(429, message);
        this.name = 'TooManyRequestsError';
    }
}
exports.TooManyRequestsError = TooManyRequestsError;
class InternalServerError extends HttpError {
    constructor(message = 'Internal Server Error') {
        super(500, message);
        this.name = 'InternalServerError';
    }
}
exports.InternalServerError = InternalServerError;
/**
 * Error handler utility
 * Converts errors to proper HTTP responses
 */
function handleError(error) {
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
function createErrorResponse() {
    const { status, message } = handleError(error);
    return {
        status: 'error',
        error: message,
        timestamp: new Date().toISOString(),
    };
}
//# sourceMappingURL=errors.js.map