/**
 * Enhanced API Fetcher with proper error handling and type safety
 * Migrated from LegacyShare with improvements for AI-BOS
 */
/**
 * API Error class for handling API-specific errors
 */
export class ApiError extends Error {
  status;
  code;
  details;
  retryable;
  constructor(message, status, code, details, retryable = false) {
    super(message);
    this.status = status;
    if (code !== undefined) {
      this.code = code;
    }
    this.details = details;
    this.retryable = retryable;
    this.name = 'ApiError';
  }
  /**
   * Check if this is a retryable error
   */
  isRetryable() {
    return this.retryable || this.status >= 500;
  }
  /**
   * Check if this is an authentication error
   */
  isAuthError() {
    return this.status === 401 || this.status === 403;
  }
  /**
   * Check if this is a validation error
   */
  isValidationError() {
    return this.status === 422 || this.code === 'VALIDATION_ERROR';
  }
}
/**
 * Enhanced API fetcher with proper error handling and type safety
 */
export async function apiFetcher(url, options = {}, config = {}) {
  const {
    baseUrl = '',
    defaultHeaders = {},
    timeout = 30000,
    retries = 3,
    retryDelay = 1000,
    onError,
    onRequest,
    onResponse,
  } = config;
  const fullUrl = baseUrl + url;
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Prepare request
      const requestOptions = {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...defaultHeaders,
          ...options.headers,
        },
      };
      // Add timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      requestOptions.signal = controller.signal;
      // Log request
      onRequest?.(fullUrl, requestOptions);
      // Make request
      const response = await fetch(fullUrl, requestOptions);
      clearTimeout(timeoutId);
      // Log response
      onResponse?.(response);
      // Handle successful response
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          const json = await response.json();
          if (isValidApiResponse(json)) {
            return json;
          } else {
            throw new ApiError(
              'Invalid API response format',
              response.status,
              'INVALID_RESPONSE_FORMAT'
            );
          }
        } else {
          // Handle non-JSON responses
          const text = await response.text();
          const requestId = response.headers.get('x-request-id');
          return {
            success: true,
            data: text,
            meta: {
              version: '1.0.0',
              timestamp: new Date().toISOString(),
              ...(requestId ? { requestId } : {}),
            },
          };
        }
      }
      // Handle error response
      const errorData = await response.json().catch(() => ({}));
      lastError = createApiErrorFromResponse(response, errorData);
    } catch (error) {
      if (error instanceof ApiError) {
        lastError = error;
      } else if (error instanceof Error) {
        lastError = new ApiError(error.message, 0, 'NETWORK_ERROR', { originalError: error }, true);
      } else {
        lastError = new ApiError(
          'Unknown error occurred',
          0,
          'UNKNOWN_ERROR',
          { originalError: error },
          true
        );
      }
      // Don't retry on non-retryable errors
      if (!lastError.isRetryable()) {
        break;
      }
      // Wait before retry (except on last attempt)
      if (attempt < retries) {
        await delay(retryDelay * Math.pow(2, attempt)); // Exponential backoff
      }
    }
  }
  // Call error handler
  onError?.(lastError);
  // Return error response
  return {
    success: false,
    error: lastError,
    meta: {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    },
  };
}
/**
 * Paginated API fetcher
 */
export async function paginatedFetcher(url, options = {}, config = {}) {
  const response = await apiFetcher(url, options, config);
  if (response.success && isPaginatedResponse(response)) {
    return response;
  }
  throw new ApiError(
    'Expected paginated response but received different format',
    0,
    'INVALID_PAGINATED_RESPONSE'
  );
}
/**
 * Create API URL with query parameters
 */
export function createApiUrl(baseUrl, path, params) {
  const url = new URL(path, baseUrl);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach((v) => url.searchParams.append(key, String(v)));
        } else {
          url.searchParams.set(key, String(value));
        }
      }
    });
  }
  return url.toString();
}
/**
 * Create paginated URL
 */
export function createPaginatedUrl(baseUrl, path, pagination, additionalParams) {
  const params = {
    page: pagination.page,
    perPage: pagination.perPage,
    ...(pagination.sortBy && { sortBy: pagination.sortBy }),
    ...(pagination.sortOrder && { sortOrder: pagination.sortOrder }),
    ...additionalParams,
  };
  return createApiUrl(baseUrl, path, params);
}
// Helper functions
function createApiErrorFromResponse(res, json) {
  const message = json.message || getDefaultErrorMessage(res.status);
  const code = json.code || getDefaultErrorCode(res.status);
  const retryable = res.status >= 500 || res.status === 429;
  return new ApiError(message, res.status, code, json.details, retryable);
}
function getDefaultErrorMessage(status) {
  const messages = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    409: 'Conflict',
    422: 'Validation Error',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
  };
  return messages[status] || 'Unknown Error';
}
function getDefaultErrorCode(status) {
  const codes = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    405: 'METHOD_NOT_ALLOWED',
    409: 'CONFLICT',
    422: 'VALIDATION_ERROR',
    429: 'RATE_LIMITED',
    500: 'INTERNAL_SERVER_ERROR',
    502: 'BAD_GATEWAY',
    503: 'SERVICE_UNAVAILABLE',
    504: 'GATEWAY_TIMEOUT',
  };
  return codes[status] || 'UNKNOWN_ERROR';
}
function isValidApiResponse(response) {
  return typeof response === 'object' && response !== null && typeof response.success === 'boolean';
}
function isPaginatedResponse(response) {
  return (
    response.success && response.meta?.pagination !== undefined && Array.isArray(response.data)
  );
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=apiFetcher.js.map
