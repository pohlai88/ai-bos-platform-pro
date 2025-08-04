/**
 * 🏷️ SIMPLE BRANDED TYPES
 *
 * Essential type safety without overengineering
 * Prevents common import and type mixing issues
 */

// Generic request/response types for type safety
type GenericRequest = {
  headers: {
    get: (name: string) => string | null;
    has: (name: string) => boolean;
    entries: () => IterableIterator<[string, string]>;
  };
  url: string;
  method: string;
  json: () => Promise<unknown>;
};

type GenericResponse = {
  json: (data: unknown, options?: { status?: number }) => { data: unknown; status: number };
};

// Simple brand type utility
export type Brand<K, T> = K & { __brand: T };

// Essential branded types for common patterns
export type NextRequestFromServer = Brand<GenericRequest, 'from-server'>;
export type NextRequestFromAuth = Brand<GenericRequest, 'from-auth'>;

// Response status enum to prevent typos
export type ResponseStatus = 'success' | 'error';

// Simple user interface
interface User {
  id: string;
  role: string;
  permissions: string[];
}

// Simple user types
export type AuthenticatedUser = Brand<User, 'authenticated'>;
export type AdminUser = Brand<User, 'admin'>;

// Simple response types with enum enforcement
export type SuccessResponse<T> = {
  data: T;
  status: ResponseStatus;
};

export type ErrorResponse = {
  error: string;
  status: ResponseStatus;
};

// Simple conversion functions
export function toAuthRequest(req: NextRequestFromServer): NextRequestFromAuth {
  return req as unknown as NextRequestFromAuth;
}

export function requireAuth(req: NextRequestFromServer): NextRequestFromAuth {
  if (!req.headers.get('authorization')) {
    throw new Error('Authorization required');
  }
  return toAuthRequest(req);
}

// Simple type guards
export function isAuthRequest(req: GenericRequest): req is NextRequestFromAuth {
  return (req as NextRequestFromAuth).__brand === 'from-auth';
}

// Simple middleware composition
export function composeMiddleware(
  req: NextRequestFromServer,
  ...middlewares: Array<(req: NextRequestFromServer) => NextRequestFromServer>
): NextRequestFromServer {
  return middlewares.reduce((req, middleware): NextRequestFromServer => middleware(req), req);
}

// Response helpers
export function createSuccessResponse<T>(data: T): SuccessResponse<T> {
  return { data, status: 'success' as ResponseStatus };
}

export function createErrorResponse(error: string): ErrorResponse {
  return { error, status: 'error' as ResponseStatus };
}

// HTTP status code conversion
export function toNextResponse<T>(
  res: SuccessResponse<T> | ErrorResponse
): GenericResponse {
  const status = res.status === 'success' ? 200 : 400;
  return {
    json: (data: unknown, options?: { status?: number }): { data: unknown; status: number; } => ({
      data,
      status: options?.status ?? status
    })
  };
}

// Types are already exported individually above
