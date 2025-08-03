import { useState, useEffect } from 'react';

export interface User {
    id: string;
    email: string;
    name: string;
    tenantId?: string;
}

export interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    loading: boolean;
    error: string | null;
}

export function useAuth() {
    const [authState, setAuthState] = useState<AuthState>({
        user: null,
        isAuthenticated: false,
        loading: true,
        error: null,
    });

    useEffect(() => {
        const checkAuth = async () => {
            try {
                setAuthState(prev => ({ ...prev, loading: true }));

                // Phase 1: Mock authentication check
                // In Phase 2, this will integrate with auth-agent
                const mockUser: User = {
                    id: 'user-1',
                    email: 'user@example.com',
                    name: 'Test User',
                    tenantId: 'tenant-1',
                };

                setAuthState({
                    user: mockUser,
                    isAuthenticated: true,
                    loading: false,
                    error: null,
                });
            } catch (err) {
                setAuthState({
                    user: null,
                    isAuthenticated: false,
                    loading: false,
                    error: err instanceof Error ? err.message : 'Authentication failed',
                });
            }
        };

        checkAuth();
    }, []);

    const login = async (email: string, _password: string): Promise<void> => {
        try {
            setAuthState(prev => ({ ...prev, loading: true, error: null }));

            // Phase 1: Mock login
            // In Phase 2, this will call auth-agent
                    const mockUser: User = {
          id: 'user-1',
          email,
          name: email.split('@')[0] ?? 'User',
          tenantId: 'tenant-1',
        };

            setAuthState({
                user: mockUser,
                isAuthenticated: true,
                loading: false,
                error: null,
            });
        } catch (err) {
            setAuthState(prev => ({
                ...prev,
                loading: false,
                error: err instanceof Error ? err.message : 'Login failed',
            }));
        }
    };

    const logout = async (): Promise<void> => {
        try {
            setAuthState(prev => ({ ...prev, loading: true }));

            // Phase 1: Mock logout
            // In Phase 2, this will call auth-agent to revoke sessions

            setAuthState({
                user: null,
                isAuthenticated: false,
                loading: false,
                error: null,
            });
        } catch (err) {
            setAuthState(prev => ({
                ...prev,
                loading: false,
                error: err instanceof Error ? err.message : 'Logout failed',
            }));
        }
    };

    return {
        ...authState,
        login,
        logout,
    };
}
