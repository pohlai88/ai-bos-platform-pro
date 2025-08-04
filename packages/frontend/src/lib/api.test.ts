import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ApiClient, authApi, aiGovernanceApi } from './api';

// Mock axios
const mockAxios = {
  create: vi.fn(),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
};

vi.mock('axios', () => ({
  default: mockAxios,
}));

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
  },
}));

describe('ApiClient', () => {
  let apiClient: ApiClient;
  let mockAxiosInstance: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockAxiosInstance = {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    };

    mockAxios.create.mockReturnValue(mockAxiosInstance);

    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
      },
      writable: true,
    });

    // Mock crypto
    Object.defineProperty(window, 'crypto', {
      value: {
        randomUUID: () => 'test-uuid-123',
      },
    });

    apiClient = new ApiClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('creates axios instance with correct configuration', () => {
      expect(mockAxios.create).toHaveBeenCalledWith({
        baseURL: 'http://localhost:3001',
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    });

    it('sets up request interceptor', () => {
      expect(mockAxiosInstance.interceptors.request.use).toHaveBeenCalled();
    });

    it('sets up response interceptor', () => {
      expect(mockAxiosInstance.interceptors.response.use).toHaveBeenCalled();
    });
  });

  describe('request interceptor', () => {
    it('adds auth token when available', () => {
      const mockGetItem = vi.fn().mockReturnValue('test-token');
      Object.defineProperty(window, 'localStorage', {
        value: { getItem: mockGetItem },
        writable: true,
      });

      const config = { headers: {} };
      const interceptor = mockAxiosInstance.interceptors.request.use.mock.calls[0][0];
      const result = interceptor(config);

      expect(result.headers.Authorization).toBe('Bearer test-token');
    });

    it('adds request ID', () => {
      const config = { headers: {} };
      const interceptor = mockAxiosInstance.interceptors.request.use.mock.calls[0][0];
      const result = interceptor(config);

      expect(result.headers['X-Request-ID']).toBe('test-uuid-123');
    });
  });

  describe('response interceptor', () => {
    it('handles successful responses', () => {
      const response = { data: { success: true } };
      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][0];
      const result = interceptor(response);

      expect(result).toBe(response);
    });

    it('handles errors and shows toast', () => {
      const error = {
        response: {
          status: 500,
          data: { error: 'Server error' },
        },
        config: { url: '/test', method: 'GET' },
        message: 'Network error',
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      interceptor(error);

      // Should call toast.error with the error message
      const { toast } = require('sonner');
      expect(toast.error).toHaveBeenCalledWith('Server error');
    });

    it('does not show toast for 401 errors', () => {
      const error = {
        response: {
          status: 401,
          data: { error: 'Unauthorized' },
        },
        config: { url: '/test', method: 'GET' },
        message: 'Unauthorized',
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      interceptor(error);

      const { toast } = require('sonner');
      expect(toast.error).not.toHaveBeenCalled();
    });
  });

  describe('HTTP methods', () => {
    it('performs GET request correctly', async () => {
      const mockResponse = { data: { success: true, data: 'test' } };
      mockAxiosInstance.get.mockResolvedValue(mockResponse);

      const result = await apiClient.get('/test');

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/test', undefined);
      expect(result).toEqual(mockResponse.data);
    });

    it('performs POST request correctly', async () => {
      const mockResponse = { data: { success: true, data: 'created' } };
      const postData = { name: 'test' };
      mockAxiosInstance.post.mockResolvedValue(mockResponse);

      const result = await apiClient.post('/test', postData);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/test', postData, undefined);
      expect(result).toEqual(mockResponse.data);
    });

    it('performs PUT request correctly', async () => {
      const mockResponse = { data: { success: true, data: 'updated' } };
      const putData = { name: 'updated' };
      mockAxiosInstance.put.mockResolvedValue(mockResponse);

      const result = await apiClient.put('/test', putData);

      expect(mockAxiosInstance.put).toHaveBeenCalledWith('/test', putData, undefined);
      expect(result).toEqual(mockResponse.data);
    });

    it('performs DELETE request correctly', async () => {
      const mockResponse = { data: { success: true } };
      mockAxiosInstance.delete.mockResolvedValue(mockResponse);

      const result = await apiClient.delete('/test');

      expect(mockAxiosInstance.delete).toHaveBeenCalledWith('/test', undefined);
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('health check', () => {
    it('performs health check correctly', async () => {
      const mockResponse = { data: { success: true, status: 'healthy' } };
      mockAxiosInstance.get.mockResolvedValue(mockResponse);

      const result = await apiClient.healthCheck();

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/health');
      expect(result).toEqual(mockResponse.data);
    });
  });
});

describe('authApi', () => {
  let mockApiClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockApiClient = {
      post: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
    };

    // Mock the apiClient instance
    vi.doMock('./api', () => ({
      apiClient: mockApiClient,
      authApi: {
        login: (email: string, password: string) =>
          mockApiClient.post('/api/auth/login', { email, password }),
        register: (data: any) => mockApiClient.post('/api/auth/register', data),
        refresh: (refreshToken: string) =>
          mockApiClient.post('/api/auth/refresh', { refreshToken }),
        logout: () => mockApiClient.post('/api/auth/logout'),
        me: () => mockApiClient.get('/api/auth/me'),
        changePassword: (currentPassword: string, newPassword: string) =>
          mockApiClient.put('/api/auth/change-password', { currentPassword, newPassword }),
        validateToken: () => mockApiClient.post('/api/auth/validate-token'),
      },
    }));
  });

  it('login calls correct endpoint', async () => {
    const mockResponse = { success: true };
    mockApiClient.post.mockResolvedValue(mockResponse);

    await authApi.login('test@example.com', 'password123');

    expect(mockApiClient.post).toHaveBeenCalledWith('/api/auth/login', {
      email: 'test@example.com',
      password: 'password123',
    });
  });

  it('register calls correct endpoint', async () => {
    const mockResponse = { success: true };
    const registerData = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      role: 'user',
    };
    mockApiClient.post.mockResolvedValue(mockResponse);

    await authApi.register(registerData);

    expect(mockApiClient.post).toHaveBeenCalledWith('/api/auth/register', registerData);
  });
});

describe('aiGovernanceApi', () => {
  let mockApiClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockApiClient = {
      post: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
    };

    // Mock the apiClient instance
    vi.doMock('./api', () => ({
      apiClient: mockApiClient,
      aiGovernanceApi: {
        query: (data: any) => mockApiClient.post('/api/ai/query', data),
        validateResponse: (data: any) => mockApiClient.post('/api/ai/validate-response', data),
        getAuditLogs: (params: any) => mockApiClient.get('/api/ai/audit-logs', { params }),
        getGovernanceStats: (params: any) =>
          mockApiClient.get('/api/ai/governance-stats', { params }),
        updateValidationRules: (rules: any) => mockApiClient.put('/api/ai/validation-rules', rules),
        getValidationRules: () => mockApiClient.get('/api/ai/validation-rules'),
        updateAuditSettings: (auditEnabled: boolean) =>
          mockApiClient.put('/api/ai/audit-settings', { auditEnabled }),
        getAuditSettings: () => mockApiClient.get('/api/ai/audit-settings'),
      },
    }));
  });

  it('query calls correct endpoint', async () => {
    const mockResponse = { success: true };
    const queryData = {
      query: 'What is AI?',
      context: { source: 'test' },
      metadata: { userId: '123' },
    };
    mockApiClient.post.mockResolvedValue(mockResponse);

    await aiGovernanceApi.query(queryData);

    expect(mockApiClient.post).toHaveBeenCalledWith('/api/ai/query', queryData);
  });

  it('validateResponse calls correct endpoint', async () => {
    const mockResponse = { success: true };
    const validationData = {
      response: {
        content: 'AI is artificial intelligence',
        confidence: 0.9,
      },
      rules: { maxLength: 1000 },
    };
    mockApiClient.post.mockResolvedValue(mockResponse);

    await aiGovernanceApi.validateResponse(validationData);

    expect(mockApiClient.post).toHaveBeenCalledWith('/api/ai/validate-response', validationData);
  });
});
