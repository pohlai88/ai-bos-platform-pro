'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { authApi } from '@/lib/api';
import { toast } from 'sonner';

/**
 * User interface
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'viewer';
  tenantId: string;
  permissions: string[];
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Auth context interface
 */
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => void;
}

/**
 * Register data interface
 */
interface RegisterData {
  email: string;
  password: string;
  name: string;
  tenantId?: string;
  role?: string;
}

/**
 * Auth context
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Auth provider component
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  /**
   * Get current user
   */
  const {
    data: userData,
    isLoading,
    refetch,
  } = useQuery(
    'user',
    async () => {
      const response = await authApi.me();
      if (response.success && response.data) {
        return response.data;
      }
      throw new Error('Failed to get user data');
    },
    {
      retry: false,
      enabled: !!localStorage.getItem('auth_token'),
      onSuccess: (data) => {
        setUser(data);
      },
      onError: () => {
        setUser(null);
        localStorage.removeItem('auth_token');
      },
    }
  );

  /**
   * Login mutation
   */
  const loginMutation = useMutation(
    async ({ email, password }: { email: string; password: string }) => {
      const response = await authApi.login(email, password);
      if (response.success && response.data) {
        const { token, user } = response.data;
        localStorage.setItem('auth_token', token);
        setUser(user);
        return user;
      }
      throw new Error(response.error || 'Login failed');
    },
    {
      onSuccess: () => {
        toast.success('Login successful');
        queryClient.invalidateQueries('user');
      },
      onError: (error: any) => {
        toast.error(error.message || 'Login failed');
      },
    }
  );

  /**
   * Register mutation
   */
  const registerMutation = useMutation(
    async (data: RegisterData) => {
      const response = await authApi.register(data);
      if (response.success && response.data) {
        const { token, user } = response.data;
        localStorage.setItem('auth_token', token);
        setUser(user);
        return user;
      }
      throw new Error(response.error || 'Registration failed');
    },
    {
      onSuccess: () => {
        toast.success('Registration successful');
        queryClient.invalidateQueries('user');
      },
      onError: (error: any) => {
        toast.error(error.message || 'Registration failed');
      },
    }
  );

  /**
   * Logout mutation
   */
  const logoutMutation = useMutation(
    async () => {
      await authApi.logout();
    },
    {
      onSuccess: () => {
        setUser(null);
        localStorage.removeItem('auth_token');
        queryClient.clear();
        toast.success('Logged out successfully');
      },
      onError: () => {
        // Even if logout fails, clear local state
        setUser(null);
        localStorage.removeItem('auth_token');
        queryClient.clear();
      },
    }
  );

  /**
   * Login function
   */
  const login = async (email: string, password: string) => {
    await loginMutation.mutateAsync({ email, password });
  };

  /**
   * Register function
   */
  const register = async (data: RegisterData) => {
    await registerMutation.mutateAsync(data);
  };

  /**
   * Logout function
   */
  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  /**
   * Refresh user data
   */
  const refreshUser = () => {
    refetch();
  };

  /**
   * Check authentication status on mount
   */
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token && !user) {
      refetch();
    }
  }, [user, refetch]);

  const value: AuthContextType = {
    user,
    isLoading: isLoading || loginMutation.isLoading || registerMutation.isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Use auth hook
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
