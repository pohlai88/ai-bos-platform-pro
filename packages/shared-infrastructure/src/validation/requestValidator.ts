import { z, ZodError } from 'zod';
import { HttpError } from '../errors/HttpError';

/**
 * Request Validation Schema
 * Base schema for validating incoming requests
 */
export const RequestValidationSchema = z.object({
  body: z.unknown().optional(),
  query: z.record(z.string(), z.string()).optional(),
  params: z.record(z.string(), z.string()).optional(),
  headers: z.record(z.string(), z.string()).optional(),
});

export type RequestValidationData = z.infer<typeof RequestValidationSchema>;

/**
 * Type-safe request validation function
 * Replaces unsafe any assignments with schema validation
 */
export const validateRequest = async <T extends z.ZodTypeAny>(
  request: Request,
  schema: T
): Promise<z.infer<T>> => {
  try {
    const body = await request.json();
    return schema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      throw HttpError.badRequest('Invalid request payload', {
        validationErrors: error.issues,
        receivedData: error.issues,
      });
    }

    if (error instanceof SyntaxError) {
      throw HttpError.badRequest('Invalid JSON in request body');
    }

    throw HttpError.fromError(error);
  }
};

/**
 * Safe JSON parsing with validation
 * Replaces unsafe await response.json() assignments
 */
export const safeParseJson = <T extends z.ZodTypeAny>(data: unknown, schema: T): z.infer<T> => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      throw HttpError.badRequest('Invalid data format', {
        validationErrors: error.issues,
        receivedData: error.issues,
      });
    }
    throw HttpError.fromError(error);
  }
};

/**
 * Type-safe query parameter validation
 */
export const validateQueryParams = <T extends z.ZodTypeAny>(
  query: Record<string, string>,
  schema: T
): z.infer<T> => {
  try {
    return schema.parse(query);
  } catch (error) {
    if (error instanceof ZodError) {
      throw HttpError.badRequest('Invalid query parameters', {
        validationErrors: error.issues,
        receivedParams: error.issues,
      });
    }
    throw HttpError.fromError(error);
  }
};

/**
 * Type-safe URL parameter validation
 */
export const validateUrlParams = <T extends z.ZodTypeAny>(
  params: Record<string, string>,
  schema: T
): z.infer<T> => {
  try {
    return schema.parse(params);
  } catch (error) {
    if (error instanceof ZodError) {
      throw HttpError.badRequest('Invalid URL parameters', {
        validationErrors: error.issues,
        receivedParams: error.issues,
      });
    }
    throw HttpError.fromError(error);
  }
};

/**
 * Type-safe header validation
 */
export const validateHeaders = <T extends z.ZodTypeAny>(
  headers: Record<string, string>,
  schema: T
): z.infer<T> => {
  try {
    return schema.parse(headers);
  } catch (error) {
    if (error instanceof ZodError) {
      throw HttpError.badRequest('Invalid headers', {
        validationErrors: error.issues,
        receivedHeaders: error.issues,
      });
    }
    throw HttpError.fromError(error);
  }
};

/**
 * Common validation schemas
 */
export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationParams = z.infer<typeof PaginationSchema>;

export const IdParamSchema = z.object({
  id: z.string().uuid(),
});

export type IdParam = z.infer<typeof IdParamSchema>;

export const SearchQuerySchema = z.object({
  q: z.string().min(1, 'Query cannot be empty').max(100),
  filters: z.string().optional(),
});

export type SearchQuery = z.infer<typeof SearchQuerySchema>;

/**
 * Validation middleware factory
 * Creates type-safe validation middleware for API routes
 */
export const createValidationMiddleware = <T extends z.ZodTypeAny>(schema: T) => {
  return async (request: Request): Promise<z.infer<T>> => {
    return validateRequest(request, schema);
  };
};

/**
 * Safe type assertion with validation
 * Replaces unsafe 'as' assertions
 */
export const safeTypeAssertion = <T extends z.ZodTypeAny>(data: unknown, schema: T): z.infer<T> => {
  return safeParseJson(data, schema);
};

/**
 * Optional validation with fallback
 * Validates if data exists, otherwise returns fallback
 */
export const validateOptional = <T extends z.ZodTypeAny>(
  data: unknown,
  schema: T,
  fallback: z.infer<T>
): z.infer<T> => {
  if (data === undefined || data === null) {
    return fallback;
  }

  try {
    return schema.parse(data);
  } catch {
    return fallback;
  }
};

/**
 * Array validation with element schema
 * Type-safe array validation
 */
export const validateArray = <T extends z.ZodTypeAny>(
  data: unknown,
  elementSchema: T
): z.infer<T>[] => {
  const arraySchema = z.array(elementSchema);
  return safeParseJson(data, arraySchema);
};

/**
 * Record validation with value schema
 * Type-safe object validation
 */
export const validateRecord = <T extends z.ZodTypeAny>(
  data: unknown,
  valueSchema: T
): Record<string, z.infer<T>> => {
  const recordSchema = z.record(z.string(), valueSchema);
  return safeParseJson(data, recordSchema) as Record<string, z.infer<T>>;
};
