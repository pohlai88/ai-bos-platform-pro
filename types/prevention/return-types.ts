/**
 * 🏷️ COMMON RETURN TYPE ALIASES
 * 
 * Standardized return types for consistent function signatures
 * Prevents type duplication and improves API clarity
 */

// Basic function types
export type VoidFn = () => void;
export type AsyncVoidFn = () => Promise<void>;
export type BooleanFn = () => boolean;
export type AsyncBooleanFn = () => Promise<boolean>;
export type StringFn = () => string;
export type AsyncStringFn = () => Promise<string>;
export type NumberFn = () => number;
export type AsyncNumberFn = () => Promise<number>;

// Generic function types
export type Fn<T> = () => T;
export type AsyncFn<T> = () => Promise<T>;
export type FnWithParams<P, R> = (...args: P[]) => R;
export type AsyncFnWithParams<P, R> = (...args: P[]) => Promise<R>;

// Common return types
export type Result<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

export type AsyncResult<T> = Promise<Result<T>>;

// API response types
export type ApiResponse<T> = {
  data: T;
  status: 'success' | 'error';
  message?: string;
};

export type AsyncApiResponse<T> = Promise<ApiResponse<T>>;

// Validation types
export type ValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

export type AsyncValidationResult = Promise<ValidationResult>;

// Health check types
export type HealthStatus = {
  healthy: boolean;
  message: string;
  details?: Record<string, unknown>;
};

export type AsyncHealthStatus = Promise<HealthStatus>;

// Permission types
export type PermissionResult = {
  allowed: boolean;
  reason?: string;
};

export type AsyncPermissionResult = Promise<PermissionResult>;

// Session types
export type SessionResult = {
  valid: boolean;
  sessionId?: string;
  userId?: string;
};

export type AsyncSessionResult = Promise<SessionResult>;

// Utility types
export type Optional<T> = T | undefined;
export type Nullable<T> = T | null;
export type Maybe<T> = T | null | undefined;

// Event handler types
export type EventHandler<T = unknown> = (event: T) => void;
export type AsyncEventHandler<T = unknown> = (event: T) => Promise<void>;

// Middleware types
export type MiddlewareFn<T = unknown> = (context: T) => void;
export type AsyncMiddlewareFn<T = unknown> = (context: T) => Promise<void>;

// Callback types
export type Callback<T = unknown> = (result: T) => void;
export type AsyncCallback<T = unknown> = (result: T) => Promise<void>;

// Factory types
export type Factory<T> = () => T;
export type AsyncFactory<T> = () => Promise<T>;
export type FactoryWithParams<P, T> = (...args: P[]) => T;
export type AsyncFactoryWithParams<P, T> = (...args: P[]) => Promise<T>;

// Predicate types
export type Predicate<T> = (value: T) => boolean;
export type AsyncPredicate<T> = (value: T) => Promise<boolean>;

// Transformer types
export type Transformer<T, U> = (value: T) => U;
export type AsyncTransformer<T, U> = (value: T) => Promise<U>;

// Reducer types
export type Reducer<T, U> = (accumulator: U, current: T) => U;
export type AsyncReducer<T, U> = (accumulator: U, current: T) => Promise<U>;

// Comparator types
export type Comparator<T> = (a: T, b: T) => number;

// Logger types
export type LoggerFn = (message: string, level?: string) => void;
export type AsyncLoggerFn = (message: string, level?: string) => Promise<void>;

// Config types
export type ConfigValidator<T> = (config: unknown) => config is T;
export type AsyncConfigValidator<T> = (config: unknown) => Promise<config is T>;

// Cache types
export type CacheFn<T> = (key: string) => T | undefined;
export type AsyncCacheFn<T> = (key: string) => Promise<T | undefined>;

// Database types
export type QueryFn<T> = (query: string) => T;
export type AsyncQueryFn<T> = (query: string) => Promise<T>;

// HTTP types
export type HttpHandler = (req: unknown, res: unknown) => void;
export type AsyncHttpHandler = (req: unknown, res: unknown) => Promise<void>;

// File system types
export type FileReader<T> = (path: string) => T;
export type AsyncFileReader<T> = (path: string) => Promise<T>;
export type FileWriter<T> = (path: string, data: T) => void;
export type AsyncFileWriter<T> = (path: string, data: T) => Promise<void>; 