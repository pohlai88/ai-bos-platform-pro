import { useState, useEffect } from 'react';

export interface Permission {
    id: string;
    name: string;
    description: string;
}

export interface UserPermissions {
    userId: string;
    permissions: Permission[];
    roles: string[];
}

export function usePermissions(userId?: string) {
    const [permissions, setPermissions] = useState<UserPermissions | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadPermissions = async () => {
            if (!userId) {
                setPermissions(null);
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                // Phase 1: Mock permissions loading
                // In Phase 2, this will load from the auth-agent
                const mockPermissions: UserPermissions = {
                    userId,
                    permissions: [
                        { id: 'read', name: 'Read Access', description: 'Basic read access' },
                        { id: 'write', name: 'Write Access', description: 'Basic write access' },
                    ],
                    roles: ['user'],
                };

                setPermissions(mockPermissions);
                setError(null);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load permissions');
            } finally {
                setLoading(false);
            }
        };

        loadPermissions();
    }, [userId]);

    const hasPermission = (permissionId: string): boolean => {
        if (!permissions) return false;
        return permissions.permissions.some(p => p.id === permissionId);
    };

    const hasRole = (roleId: string): boolean => {
        if (!permissions) return false;
        return permissions.roles.includes(roleId);
    };

    return { permissions, loading, error, hasPermission, hasRole };
}
