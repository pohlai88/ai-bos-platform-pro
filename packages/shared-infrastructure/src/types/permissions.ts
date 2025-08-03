/**
 * Permission Types
 * Supporting types for permission system
 */

export type Permission = string;

export type PermissionCheck = string;

export interface PermissionContext {
    userId?: string;
    tenantId?: string;
    role?: string;
    resource?: string;
    action?: string;
    metadata?: Record<string, unknown>;
}

export interface PermissionPolicy {
    id: string;
    name: string;
    description?: string;
    permissions: Permission[];
    conditions?: PermissionCondition[];
    priority: number;
    isActive: boolean;
}

export interface PermissionCondition {
    type: 'time' | 'ip' | 'device' | 'tenant' | 'user' | 'custom';
    value: unknown;
    operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than';
}

export interface PermissionResult {
    allowed: boolean;
    permission: PermissionCheck;
    reason?: string;
    context?: PermissionContext;
    timestamp: Date;
}
