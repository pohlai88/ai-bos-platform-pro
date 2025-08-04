/**
 * Enhanced API Fetcher with proper error handling and type safety
 * Migrated from LegacyShare with improvements for AI-BOS
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
  meta?: ApiMeta;
}
export interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  meta: ApiMeta & {
    pagination: {
      total: number;
      page: number;
      perPage: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}
export interface PaginationParams {
  page: number;
  perPage: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
export interface ApiMeta {
  version: string;
  timestamp: string;
  requestId?: string;
  processingTime?: number;
  pagination?: {
    total: number;
    page: number;
    perPage: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  rateLimit?: {
    limit: number;
    remaining: number;
    reset: number;
    retryAfter?: number;
  };
  cache?: {
    cached: boolean;
    ttl?: number;
    etag?: string;
  };
}
/**
 * API Error class for handling API-specific errors
 */
export declare class ApiError extends Error {
  status: number;
  code?: string;
  details?: any;
  retryable: boolean;
  constructor(message: string, status: number, code?: string, details?: any, retryable?: boolean);
  /**
   * Check if this is a retryable error
   */
  isRetryable(): boolean;
  /**
   * Check if this is an authentication error
   */
  isAuthError(): boolean;
  /**
   * Check if this is a validation error
   */
  isValidationError(): boolean;
}
/**
 * API Fetcher configuration
 */
export interface ApiFetcherConfig {
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  onError?: (error: ApiError) => void;
  onRequest?: (url: string, options: RequestInit) => void;
  onResponse?: (response: Response) => void;
}
/**
 * Enhanced API fetcher with proper error handling and type safety
 */
export declare function apiFetcher<T>(
  url: string,
  options?: RequestInit,
  config?: ApiFetcherConfig
): Promise<ApiResponse<T>>;
/**
 * Paginated API fetcher
 */
export declare function paginatedFetcher<T>(
  url: string,
  options?: RequestInit,
  config?: ApiFetcherConfig
): Promise<PaginatedApiResponse<T>>;
/**
 * Create API URL with query parameters
 */
export declare function createApiUrl(
  baseUrl: string,
  path: string,
  params?: Record<string, unknown>
): string;
/**
 * Create paginated URL
 */
export declare function createPaginatedUrl(
  baseUrl: string,
  path: string,
  pagination: PaginationParams,
  additionalParams?: Record<string, unknown>
): string;
