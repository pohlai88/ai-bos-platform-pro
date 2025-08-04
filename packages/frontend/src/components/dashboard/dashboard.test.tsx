import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Dashboard } from './dashboard';
import { AuthProvider } from '@/contexts/auth-context';

// Mock the auth context
const mockLogout = vi.fn();

const mockUser = {
  id: '1',
  email: 'test@example.com',
  name: 'Test User',
  role: 'user' as const,
  tenantId: 'tenant-1',
  permissions: ['ai:query', 'ai:govern'],
  isActive: true,
  emailVerified: true,
  lastLoginAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

vi.mock('@/contexts/auth-context', async () => {
  const actual = await vi.importActual('@/contexts/auth-context');
  return {
    ...actual,
    useAuth: () => ({
      user: mockUser,
      logout: mockLogout,
      isLoading: false,
      isAuthenticated: true,
      login: vi.fn(),
      register: vi.fn(),
      refreshUser: vi.fn(),
    }),
  };
});

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders dashboard header correctly', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByText('AI-BOS')).toBeInTheDocument();
    expect(screen.getByText('Platform')).toBeInTheDocument();
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('user')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
  });

  it('displays user information in welcome card', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByText('Welcome, Test User!')).toBeInTheDocument();
    expect(screen.getByText(/you're logged in as a user/i)).toBeInTheDocument();
    expect(screen.getByText(/test@example.com/i)).toBeInTheDocument();
    expect(screen.getByText(/user/i)).toBeInTheDocument();
    expect(screen.getByText(/tenant-1/i)).toBeInTheDocument();
  });

  it('renders all feature cards', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByText('AI Queries')).toBeInTheDocument();
    expect(screen.getByText('Governance')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Quick Stats')).toBeInTheDocument();
  });

  it('displays quick stats', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByText('Total Queries')).toBeInTheDocument();
    expect(screen.getByText('Valid Responses')).toBeInTheDocument();
    expect(screen.getByText('Blocked Queries')).toBeInTheDocument();

    // Check that stats show 0 initially
    const stats = screen.getAllByText('0');
    expect(stats).toHaveLength(3);
  });

  it('handles logout when logout button is clicked', async () => {
    mockLogout.mockResolvedValueOnce(undefined);

    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    const logoutButton = screen.getByRole('button', { name: /logout/i });
    fireEvent.click(logoutButton);

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalled();
    });
  });

  it('displays feature card descriptions', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByText(/submit AI queries with governance controls/i)).toBeInTheDocument();
    expect(screen.getByText(/manage AI governance rules and policies/i)).toBeInTheDocument();
    expect(screen.getByText(/view AI usage analytics and insights/i)).toBeInTheDocument();
    expect(screen.getByText(/manage your account and platform settings/i)).toBeInTheDocument();
    expect(screen.getByText(/your recent activity summary/i)).toBeInTheDocument();
  });

  it('renders action buttons in feature cards', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByRole('button', { name: /new AI query/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /view rules/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /view analytics/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open settings/i })).toBeInTheDocument();
  });

  it('formats last login date correctly', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    // The date should be formatted and displayed
    expect(screen.getByText(/1\/1\/2024/i)).toBeInTheDocument();
  });

  it('handles user without last login date', () => {
    const userWithoutLastLogin = {
      ...mockUser,
      lastLoginAt: undefined,
    };

    vi.mocked(require('@/contexts/auth-context').useAuth).mockReturnValue({
      user: userWithoutLastLogin,
      logout: mockLogout,
      isLoading: false,
      isAuthenticated: true,
      login: vi.fn(),
      register: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    expect(screen.getByText(/never/i)).toBeInTheDocument();
  });

  it('displays user role badge correctly', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    const roleBadge = screen.getByText('user');
    expect(roleBadge).toHaveClass('badge', 'badge-secondary');
  });

  it('has proper responsive layout classes', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    const mainContent = screen.getByRole('main');
    expect(mainContent).toHaveClass('max-w-7xl', 'mx-auto', 'px-4', 'sm:px-6', 'lg:px-8', 'py-8');
  });

  it('renders with proper background and styling', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    const container = screen.getByText('AI-BOS').closest('div');
    expect(container).toHaveClass('min-h-screen', 'bg-secondary-50');
  });

  it('handles logout error gracefully', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockLogout.mockRejectedValueOnce(new Error('Logout failed'));

    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    const logoutButton = screen.getByRole('button', { name: /logout/i });
    fireEvent.click(logoutButton);

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalledWith('Logout failed:', expect.any(Error));
    });

    consoleError.mockRestore();
  });
});
