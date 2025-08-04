import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { toast } from 'sonner';

/**
 * API client configuration
 */
const API_BASE_URL = process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:3001';

/**
 * API response types
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
  requestId?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * API client class
 */
export class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add auth token if available
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Add request ID
        config.headers['X-Request-ID'] = crypto.randomUUID();

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response: AxiosResponse<ApiResponse>) => {
        return response;
      },
      (error) => {
        this.handleError(error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get auth token from localStorage
   */
  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('auth_token');
  }

  /**
   * Handle API errors
   */
  private handleError(error: any) {
    const message = error.response?.data?.error || error.message || 'An error occurred';

    // Don't show toast for 401 errors (handled by auth)
    if (error.response?.status !== 401) {
      toast.error(message);
    }

    // Log error for debugging
    console.error('API Error:', {
      status: error.response?.status,
      message,
      url: error.config?.url,
      method: error.config?.method,
    });
  }

  /**
   * Generic GET request
   */
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.get<ApiResponse<T>>(url, config);
    return response.data;
  }

  /**
   * Generic POST request
   */
  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.post<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  /**
   * Generic PUT request
   */
  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.put<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  /**
   * Generic DELETE request
   */
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.delete<ApiResponse<T>>(url, config);
    return response.data;
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<ApiResponse> {
    return this.get('/health');
  }

  /**
   * Get API documentation
   */
  async getApiDocs(): Promise<ApiResponse> {
    return this.get('/api/docs');
  }
}

/**
 * Singleton API client instance
 */
export const apiClient = new ApiClient();

/**
 * Auth API methods
 */
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/api/auth/login', { email, password }),

  register: (data: {
    email: string;
    password: string;
    name: string;
    tenantId?: string;
    role?: string;
  }) => apiClient.post('/api/auth/register', data),

  refresh: (refreshToken: string) => apiClient.post('/api/auth/refresh', { refreshToken }),

  logout: () => apiClient.post('/api/auth/logout'),

  me: () => apiClient.get('/api/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.put('/api/auth/change-password', { currentPassword, newPassword }),

  validateToken: () => apiClient.post('/api/auth/validate-token'),
};

/**
 * AI Governance API methods
 */
export const aiGovernanceApi = {
  query: (data: {
    query: string;
    context?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) => apiClient.post('/api/ai/query', data),

  validateResponse: (data: {
    response: {
      content: string;
      queryId?: string;
      confidence?: number;
      sources?: string[];
      metadata?: Record<string, unknown>;
    };
    rules?: Record<string, unknown>;
  }) => apiClient.post('/api/ai/validate-response', data),

  getAuditLogs: (params: { start: string; end: string; userId?: string; tenantId?: string }) =>
    apiClient.get('/api/ai/audit-logs', { params }),

  getGovernanceStats: (params: { start: string; end: string }) =>
    apiClient.get('/api/ai/governance-stats', { params }),

  updateValidationRules: (rules: Record<string, unknown>) =>
    apiClient.put('/api/ai/validation-rules', rules),

  getValidationRules: () => apiClient.get('/api/ai/validation-rules'),

  updateAuditSettings: (auditEnabled: boolean) =>
    apiClient.put('/api/ai/audit-settings', { auditEnabled }),

  getAuditSettings: () => apiClient.get('/api/ai/audit-settings'),
};
