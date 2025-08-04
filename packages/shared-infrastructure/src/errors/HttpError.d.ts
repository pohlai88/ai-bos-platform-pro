import { z } from 'zod';
/**
 * HTTP Error Schema
 * Validates error structure for type safety
 */
export declare const HttpErrorSchema: z.ZodObject<
  {
    statusCode: z.ZodNumber;
    message: z.ZodString;
    code: z.ZodOptional<z.ZodString>;
    details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    timestamp: z.ZodString;
    requestId: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
>;
export type HttpErrorData = z.infer<typeof HttpErrorSchema>;
/**
 * Error Response Schema
 */
export declare const ErrorResponseSchema: z.ZodObject<
  {
    success: z.ZodLiteral<false>;
    error: z.ZodString;
    code: z.ZodOptional<z.ZodString>;
    details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    timestamp: z.ZodString;
    requestId: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
/**
 * Structured HTTP Error Class
 * Replaces raw Error objects with type-safe error handling
 */
export declare class HttpError extends Error {
  readonly statusCode: number;
  readonly code: string | undefined;
  readonly details: Record<string, unknown> | undefined;
  readonly timestamp: string;
  readonly requestId: string | undefined;
  constructor(
    statusCode: number,
    message: string,
    options?: {
      code?: string;
      details?: Record<string, unknown>;
      requestId?: string;
    }
  );
  /**
   * Convert to standardized error response
   */
  toErrorResponse(): ErrorResponse;
  /**
   * Validate error structure
   */
  validate(): HttpErrorData;
  /**
   * Create from unknown error
   */
  static fromError(error: unknown, statusCode?: number): HttpError;
  /**
   * Common HTTP error constructors
   */
  static badRequest(message: string, details?: Record<string, unknown>): HttpError;
  static unauthorized(message?: string, details?: Record<string, unknown>): HttpError;
  static forbidden(message?: string, details?: Record<string, unknown>): HttpError;
  static notFound(message?: string, details?: Record<string, unknown>): HttpError;
  static conflict(message: string, details?: Record<string, unknown>): HttpError;
  static unprocessableEntity(message: string, details?: Record<string, unknown>): HttpError;
  static tooManyRequests(message?: string, details?: Record<string, unknown>): HttpError;
  static internalServerError(message?: string, details?: Record<string, unknown>): HttpError;
  static notImplemented(message?: string, details?: Record<string, unknown>): HttpError;
  static serviceUnavailable(message?: string, details?: Record<string, unknown>): HttpError;
}
/**
 * Error Handler Utilities
 * Type-safe error handling functions
 */
export declare const handleError: (error: unknown) => HttpError;
export declare const isHttpError: (error: unknown) => error is HttpError;
export declare const validateErrorResponse: (data: unknown) => ErrorResponse;
/**
 * Async Error Wrapper
 * Safely wraps async functions with error handling
 */
export declare const withErrorHandling: <T extends unknown[], R>(
  fn: (...args: T) => Promise<R>
) => (...args: T) => Promise<R>;
/**
 * Error Response Builder
 * Type-safe error response creation
 */
export declare const createErrorResponse: (error: HttpError, requestId?: string) => ErrorResponse;
