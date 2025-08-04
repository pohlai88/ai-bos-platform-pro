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
export declare class HttpError extends Error {
    status: number;
    constructor(status: number, message: string);
}
/**
 * Common HTTP error constructors
 */
export declare class BadRequestError extends HttpError {
    constructor(message?: string);
}
export declare class UnauthorizedError extends HttpError {
    constructor(message?: string);
}
export declare class ForbiddenError extends HttpError {
    constructor(message?: string);
}
export declare class NotFoundError extends HttpError {
    constructor(message?: string);
}
export declare class ConflictError extends HttpError {
    constructor(message?: string);
}
export declare class TooManyRequestsError extends HttpError {
    constructor(message?: string);
}
export declare class InternalServerError extends HttpError {
    constructor(message?: string);
}
/**
 * Error handler utility
 * Converts errors to proper HTTP responses
 */
export declare function handleError(error: unknown): {
    status: number;
    message: string;
};
/**
 * Error response helper
 * Creates consistent error response structure
 */
export declare function createErrorResponse(): void;
//# sourceMappingURL=errors.d.ts.map