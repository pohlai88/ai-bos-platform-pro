import { z } from 'zod';
/**
 * Email validation schema
 */
export declare const emailSchema: z.ZodString;
/**
 * Password validation schema
 */
export declare const passwordSchema: z.ZodString;
/**
 * UUID validation schema
 */
export declare const uuidSchema: z.ZodString;
/**
 * URL validation schema
 */
export declare const urlSchema: z.ZodString;
/**
 * Date validation schema
 */
export declare const dateSchema: z.ZodString;
/**
 * Environment validation schema
 */
export declare const environmentSchema: z.ZodEnum<{
  development: 'development';
  production: 'production';
  test: 'test';
}>;
/**
 * Log level validation schema
 */
export declare const logLevelSchema: z.ZodEnum<{
  error: 'error';
  debug: 'debug';
  info: 'info';
  warn: 'warn';
}>;
/**
 * Version validation schema
 */
export declare const versionSchema: z.ZodString;
/**
 * Validate a value against a schema
 */
export declare function validate<T>(
  schema: z.ZodSchema<T>,
  value: unknown
):
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
    };
/**
 * Safe parse a value against a schema
 */
export declare function safeParse<T>(
  schema: z.ZodSchema<T>,
  value: unknown
): z.ZodSafeParseResult<T>;
