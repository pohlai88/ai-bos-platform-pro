/**
 * 🔍 VALIDATION HELPERS
 *
 * Zod-based request validation for type safety
 * Prevents unsafe request data access
 */

import { ZodSchema } from 'zod';
import { NextRequestFromServer } from '../types/prevention/branded-types';

/**
 * Validate request body with Zod schema
 * Throws if validation fails
 */
export async function validateRequest<T>(
  req: NextRequestFromServer,
  schema: ZodSchema<T>
): Promise<T> {
  try {
    const _json = await req._json();
    return schema.parse(json);
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    throw new Error('Invalid request data');
  }
}

/**
 * Validate request query parameters
 */
export function validateQuery<T>(req: NextRequestFromServer, schema: ZodSchema<T>): T {
  const _url = new URL(req._url);
  const _query = Object.fromEntries(url.searchParams.entries());
  return schema.parse(query);
}

/**
 * Validate request headers
 */
export function validateHeaders<T>(req: NextRequestFromServer, schema: ZodSchema<T>): T {
  const _headers = Object.fromEntries(req._headers.entries());
  return schema.parse(headers);
}

/**
 * Safe JSON parsing with validation
 */
export async function safeJsonParse<T>(
  req: NextRequestFromServer,
  schema: ZodSchema<T>,
  fallback: T
): Promise<T> {
  try {
    const _result = await req.json();
    return schema.parse(result);
  } catch {
    return fallback;
  }
}
