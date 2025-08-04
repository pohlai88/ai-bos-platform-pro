import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from 'react-query';
import { AuthProvider } from '@/contexts/auth-context';
import { LoginForm } from '@/components/auth/login-form';
import { RegisterForm } from '@/components/auth/register-form';
import { Dashboard } from '@/components/dashboard/dashboard';

// Mock the API client
const mockAuthApi = {
  login: vi.fn(),
  register: vi.fn(),
  me: vi.fn(),
  logout: vi.fn(),
};

vi.mock('@/lib/api', () => ({
  authApi: mockAuthApi,
}));

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('Authentication Flow Integration', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const renderWithProviders = (component: React.ReactNode) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{component}</AuthProvider>
      </QueryClientProvider>
    );
  };

  describe('Registration Flow', () => {
    it('completes full registration flow successfully', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user' as const,
        tenantId: 'tenant-1',
        permissions: ['ai:query'],
        isActive: true,
        emailVerified: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      mockAuthApi.register.mockResolvedValue({
        success: true,
        data: {
          token: 'test-token',
          user: mockUser,
        },
      });

      mockAuthApi.me.mockResolvedValue({
        success: true,
        data: mockUser,
      });

      renderWithProviders(<RegisterForm />);

      // Fill out registration form
      fireEvent.change(screen.getByLabelText(/full name/i), {
        target: { value: 'Test User' },
      });
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/^password$/i), {
        target: { value: 'password123' },
      });
      fireEvent.change(screen.getByLabelText(/confirm password/i), {
        target: { value: 'password123' },
      });

      // Submit form
      fireEvent.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(mockAuthApi.register).toHaveBeenCalledWith({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          role: 'user',
        });
      });

      // Check that token was stored
      expect(localStorage.setItem).toHaveBeenCalledWith('auth_token', 'test-token');
    });

    it('handles registration validation errors', async () => {
      renderWithProviders(<RegisterForm />);

      // Try to submit with invalid data
      fireEvent.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
        expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
        expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
      });

      expect(mockAuthApi.register).not.toHaveBeenCalled();
    });

    it('handles registration API errors', async () => {
      mockAuthApi.register.mockRejectedValue(new Error('Email already exists'));

      renderWithProviders(<RegisterForm />);

      // Fill out form with valid data
      fireEvent.change(screen.getByLabelText(/full name/i), {
        target: { value: 'Test User' },
      });
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/^password$/i), {
        target: { value: 'password123' },
      });
      fireEvent.change(screen.getByLabelText(/confirm password/i), {
        target: { value: 'password123' },
      });

      fireEvent.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(screen.getByText('Email already exists')).toBeInTheDocument();
      });
    });
  });

  describe('Login Flow', () => {
    it('completes full login flow successfully', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user' as const,
        tenantId: 'tenant-1',
        permissions: ['ai:query'],
        isActive: true,
        emailVerified: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      mockAuthApi.login.mockResolvedValue({
        success: true,
        data: {
          token: 'test-token',
          user: mockUser,
        },
      });

      mockAuthApi.me.mockResolvedValue({
        success: true,
        data: mockUser,
      });

      renderWithProviders(<LoginForm />);

      // Fill out login form
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'password123' },
      });

      // Submit form
      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(mockAuthApi.login).toHaveBeenCalledWith('test@example.com', 'password123');
      });

      // Check that token was stored
      expect(localStorage.setItem).toHaveBeenCalledWith('auth_token', 'test-token');
    });

    it('handles login validation errors', async () => {
      renderWithProviders(<LoginForm />);

      // Try to submit with invalid data
      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
        expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
      });

      expect(mockAuthApi.login).not.toHaveBeenCalled();
    });

    it('handles login API errors', async () => {
      mockAuthApi.login.mockRejectedValue(new Error('Invalid credentials'));

      renderWithProviders(<LoginForm />);

      // Fill out form with valid data
      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'password123' },
      });

      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
      });
    });
  });

  describe('Dashboard Integration', () => {
    it('displays user information correctly when authenticated', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user' as const,
        tenantId: 'tenant-1',
        permissions: ['ai:query'],
        isActive: true,
        emailVerified: true,
        lastLoginAt: '2024-01-01T00:00:00Z',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      // Mock authenticated state
      localStorage.getItem.mockReturnValue('test-token');
      mockAuthApi.me.mockResolvedValue({
        success: true,
        data: mockUser,
      });

      renderWithProviders(<Dashboard />);

      await waitFor(() => {
        expect(screen.getByText('Welcome, Test User!')).toBeInTheDocument();
        expect(screen.getByText('test@example.com')).toBeInTheDocument();
        expect(screen.getByText('user')).toBeInTheDocument();
        expect(screen.getByText('tenant-1')).toBeInTheDocument();
      });
    });

    it('handles logout successfully', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user' as const,
        tenantId: 'tenant-1',
        permissions: ['ai:query'],
        isActive: true,
        emailVerified: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      localStorage.getItem.mockReturnValue('test-token');
      mockAuthApi.me.mockResolvedValue({
        success: true,
        data: mockUser,
      });
      mockAuthApi.logout.mockResolvedValue({ success: true });

      renderWithProviders(<Dashboard />);

      await waitFor(() => {
        expect(screen.getByText('Test User')).toBeInTheDocument();
      });

      // Click logout
      fireEvent.click(screen.getByRole('button', { name: /logout/i }));

      await waitFor(() => {
        expect(mockAuthApi.logout).toHaveBeenCalled();
        expect(localStorage.removeItem).toHaveBeenCalledWith('auth_token');
      });
    });

    it('displays all dashboard features', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user' as const,
        tenantId: 'tenant-1',
        permissions: ['ai:query'],
        isActive: true,
        emailVerified: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      localStorage.getItem.mockReturnValue('test-token');
      mockAuthApi.me.mockResolvedValue({
        success: true,
        data: mockUser,
      });

      renderWithProviders(<Dashboard />);

      await waitFor(() => {
        // Check all feature cards are present
        expect(screen.getByText('AI Queries')).toBeInTheDocument();
        expect(screen.getByText('Governance')).toBeInTheDocument();
        expect(screen.getByText('Analytics')).toBeInTheDocument();
        expect(screen.getByText('Settings')).toBeInTheDocument();
        expect(screen.getByText('Quick Stats')).toBeInTheDocument();

        // Check action buttons
        expect(screen.getByRole('button', { name: /new AI query/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /view rules/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /view analytics/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /open settings/i })).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('handles network errors gracefully', async () => {
      mockAuthApi.login.mockRejectedValue(new Error('Network error'));

      renderWithProviders(<LoginForm />);

      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'password123' },
      });

      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });
    });

    it('handles server errors gracefully', async () => {
      mockAuthApi.login.mockRejectedValue(new Error('Internal server error'));

      renderWithProviders(<LoginForm />);

      fireEvent.change(screen.getByLabelText(/email address/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByLabelText(/password/i), {
        target: { value: 'password123' },
      });

      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Internal server error')).toBeInTheDocument();
      });
    });
  });
});
