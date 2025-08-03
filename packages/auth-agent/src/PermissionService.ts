// Permission management for AI-BOS
import { PermissionRequest } from './types';

export interface Permission {
    id: string;
    name: string;
    description: string;
    resource: string;
    action: string;
    conditions?: PermissionCondition[];
}

export interface PermissionCondition {
    type: 'time' | 'ip' | 'device' | 'tenant' | 'user' | 'custom';
    operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'in' | 'not_in' | 'greater_than' | 'less_than';
    field: string;
    value: any;
}

export interface Role {
    id: string;
    name: string;
    description: string;
    permissions: string[]; // Permission IDs
    inherits?: string[]; // Role IDs to inherit from
    metadata?: Record<string, any>;
}

export interface PermissionPolicy {
    id: string;
    name: string;
    description: string;
    effect: 'allow' | 'deny';
    resources: string[];
    actions: string[];
    conditions?: PermissionCondition[];
    priority: number;
}

export interface TenantPermissions {
    tenantId: string;
    roles: Role[];
    policies: PermissionPolicy[];
    customPermissions: Permission[];
    metadata?: Record<string, any>;
}

export interface PermissionResult {
    allowed: boolean;
    reason?: string;
    policy?: PermissionPolicy;
    conditions?: PermissionCondition[];
    metadata?: Record<string, any>;
}

export interface PermissionContext {
    userId: string;
    tenantId?: string;
    userRoles: string[];
    userPermissions: string[];
    ipAddress?: string;
    userAgent?: string;
    deviceType?: string;
    timestamp: Date;
    sessionId?: string;
    requestMetadata?: Record<string, any>;
}

export class PermissionService {
    private permissions: Map<string, Permission> = new Map();
    private roles: Map<string, Role> = new Map();
    private policies: Map<string, PermissionPolicy> = new Map();
    private tenantPermissions: Map<string, TenantPermissions> = new Map();

    constructor() {
        this.initializeDefaultPermissions();
    }

    private initializeDefaultPermissions(): void {
        // Initialize default permissions
        const defaultPermissions: Permission[] = [
            {
                id: 'read',
                name: 'Read Access',
                description: 'Basic read access to resources',
                resource: '*',
                action: 'read',
            },
            {
                id: 'write',
                name: 'Write Access',
                description: 'Basic write access to resources',
                resource: '*',
                action: 'write',
            },
            {
                id: 'delete',
                name: 'Delete Access',
                description: 'Delete access to resources',
                resource: '*',
                action: 'delete',
            },
            {
                id: 'admin',
                name: 'Administrator Access',
                description: 'Full administrative access',
                resource: '*',
                action: '*',
            },
            {
                id: 'ai_access',
                name: 'AI Access',
                description: 'Access to AI features',
                resource: 'ai',
                action: '*',
            },
            {
                id: 'document_access',
                name: 'Document Access',
                description: 'Access to document management',
                resource: 'documents',
                action: '*',
            },
            {
                id: 'user_management',
                name: 'User Management',
                description: 'Manage users and permissions',
                resource: 'users',
                action: '*',
            },
        ];

        // Initialize default roles
        const defaultRoles: Role[] = [
            {
                id: 'user',
                name: 'User',
                description: 'Basic user role',
                permissions: ['read', 'ai_access', 'document_access'],
            },
            {
                id: 'admin',
                name: 'Administrator',
                description: 'Administrator role',
                permissions: ['read', 'write', 'delete', 'admin', 'user_management'],
                inherits: ['user'],
            },
            {
                id: 'ai_user',
                name: 'AI User',
                description: 'User with AI access',
                permissions: ['read', 'ai_access'],
            },
        ];

        // Initialize default policies
        const defaultPolicies: PermissionPolicy[] = [
            {
                id: 'default_allow',
                name: 'Default Allow',
                description: 'Default allow policy for basic operations',
                effect: 'allow',
                resources: ['*'],
                actions: ['read'],
                priority: 100,
            },
            {
                id: 'admin_deny',
                name: 'Admin Deny',
                description: 'Deny admin operations to non-admin users',
                effect: 'deny',
                resources: ['users', 'system'],
                actions: ['*'],
                conditions: [
                    {
                        type: 'user',
                        operator: 'not_in',
                        field: 'roles',
                        value: ['admin'],
                    },
                ],
                priority: 200,
            },
        ];

        // Add default permissions
        defaultPermissions.forEach(permission => {
            this.permissions.set(permission.id, permission);
        });

        // Add default roles
        defaultRoles.forEach(role => {
            this.roles.set(role.id, role);
        });

        // Add default policies
        defaultPolicies.forEach(policy => {
            this.policies.set(policy.id, policy);
        });
    }

    // Permission management
    addPermission(permission: Permission): void {
        this.permissions.set(permission.id, permission);
    }

    getPermission(permissionId: string): Permission | undefined {
        return this.permissions.get(permissionId);
    }

    getAllPermissions(): Permission[] {
        return Array.from(this.permissions.values());
    }

    removePermission(permissionId: string): boolean {
        return this.permissions.delete(permissionId);
    }

    // Role management
    addRole(role: Role): void {
        this.roles.set(role.id, role);
    }

    getRole(roleId: string): Role | undefined {
        return this.roles.get(roleId);
    }

    getAllRoles(): Role[] {
        return Array.from(this.roles.values());
    }

    removeRole(roleId: string): boolean {
        return this.roles.delete(roleId);
    }

    getRolePermissions(roleId: string): string[] {
        const role = this.roles.get(roleId);
        if (!role) return [];

        const permissions = new Set<string>(role.permissions);

        // Add inherited permissions
        if (role.inherits) {
            role.inherits.forEach(inheritedRoleId => {
                const inheritedPermissions = this.getRolePermissions(inheritedRoleId);
                inheritedPermissions.forEach(permission => permissions.add(permission));
            });
        }

        return Array.from(permissions);
    }

    // Policy management
    addPolicy(policy: PermissionPolicy): void {
        this.policies.set(policy.id, policy);
    }

    getPolicy(policyId: string): PermissionPolicy | undefined {
        return this.policies.get(policyId);
    }

    getAllPolicies(): PermissionPolicy[] {
        return Array.from(this.policies.values());
    }

    removePolicy(policyId: string): boolean {
        return this.policies.delete(policyId);
    }

    // Tenant permission management
    setTenantPermissions(tenantId: string, tenantPermissions: TenantPermissions): void {
        this.tenantPermissions.set(tenantId, tenantPermissions);
    }

    getTenantPermissions(tenantId: string): TenantPermissions | undefined {
        return this.tenantPermissions.get(tenantId);
    }

    removeTenantPermissions(tenantId: string): boolean {
        return this.tenantPermissions.delete(tenantId);
    }

    // Permission validation
    validatePermission(request: PermissionRequest, context: PermissionContext): PermissionResult {
        // Check if user has explicit permission
        const hasExplicitPermission = this.checkExplicitPermission(request, context);
        if (hasExplicitPermission.allowed) {
            return hasExplicitPermission;
        }

        // Check policies
        const policyResult = this.evaluatePolicies(request, context);
        if (policyResult.allowed !== undefined) {
            return policyResult;
        }

        // Default deny
        return {
            allowed: false,
            reason: 'No explicit permission or policy found',
        };
    }

    private checkExplicitPermission(request: PermissionRequest, context: PermissionContext): PermissionResult {
        // Check user's direct permissions
        for (const permissionId of context.userPermissions) {
            const permission = this.permissions.get(permissionId);
            if (permission && this.matchesPermission(request, permission)) {
                return {
                    allowed: true,
                    reason: `User has explicit permission: ${permission.name}`,
                    metadata: { permissionId },
                };
            }
        }

        // Check role-based permissions
        for (const roleId of context.userRoles) {
            const rolePermissions = this.getRolePermissions(roleId);
            for (const permissionId of rolePermissions) {
                const permission = this.permissions.get(permissionId);
                if (permission && this.matchesPermission(request, permission)) {
                    return {
                        allowed: true,
                        reason: `User has permission through role: ${roleId}`,
                        metadata: { roleId, permissionId },
                    };
                }
            }
        }

        return { allowed: false };
    }

    private matchesPermission(request: PermissionRequest, permission: Permission): boolean {
        // Check resource match
        if (permission.resource !== '*' && permission.resource !== request.resource) {
            return false;
        }

        // Check action match
        if (permission.action !== '*' && permission.action !== request.action) {
            return false;
        }

        // Check conditions if any
        if (permission.conditions) {
            return this.evaluateConditions(permission.conditions, request);
        }

        return true;
    }

    private evaluatePolicies(request: PermissionRequest, context: PermissionContext): PermissionResult {
        const applicablePolicies = this.getAllPolicies()
            .filter(policy => this.isPolicyApplicable(policy, request, context))
            .sort((a, b) => b.priority - a.priority); // Higher priority first

        for (const policy of applicablePolicies) {
            const conditionsMet = !policy.conditions || this.evaluateConditions(policy.conditions, request);

            if (conditionsMet) {
                return {
                    allowed: policy.effect === 'allow',
                    reason: `Policy ${policy.name} ${policy.effect}ed the request`,
                    policy,
                };
            }
        }

        return { allowed: false };
    }

    private isPolicyApplicable(policy: PermissionPolicy, request: PermissionRequest, _context: PermissionContext): boolean {
        // Check if policy applies to the resource
        if (!policy.resources.includes('*') && !policy.resources.includes(request.resource)) {
            return false;
        }

        // Check if policy applies to the action
        if (!policy.actions.includes('*') && !policy.actions.includes(request.action)) {
            return false;
        }

        return true;
    }

    private evaluateConditions(conditions: PermissionCondition[], request: PermissionRequest): boolean {
        return conditions.every(condition => {
            switch (condition.type) {
                case 'time':
                    return this.evaluateTimeCondition(condition);
                case 'ip':
                    return this.evaluateIpCondition(condition);
                case 'device':
                    return this.evaluateDeviceCondition(condition);
                case 'tenant':
                    return this.evaluateTenantCondition(condition, request);
                case 'user':
                    return this.evaluateUserCondition(condition, request);
                case 'custom':
                    return this.evaluateCustomCondition(condition, request);
                default:
                    return false;
            }
        });
    }

    private evaluateTimeCondition(condition: PermissionCondition): boolean {
        const now = new Date();
        const timeValue = condition.value;

        switch (condition.operator) {
            case 'greater_than':
                return now.getTime() > new Date(timeValue).getTime();
            case 'less_than':
                return now.getTime() < new Date(timeValue).getTime();
            default:
                return false;
        }
    }

    private evaluateIpCondition(_condition: PermissionCondition): boolean {
        // This would be implemented with actual IP checking logic
        return true; // Placeholder
    }

    private evaluateDeviceCondition(_condition: PermissionCondition): boolean {
        // This would be implemented with actual device checking logic
        return true; // Placeholder
    }

    private evaluateTenantCondition(condition: PermissionCondition, request: PermissionRequest): boolean {
        const tenantId = request.tenantId;
        if (!tenantId) return false;

        switch (condition.operator) {
            case 'equals':
                return tenantId === condition.value;
            case 'not_equals':
                return tenantId !== condition.value;
            case 'in':
                return Array.isArray(condition.value) && condition.value.includes(tenantId);
            case 'not_in':
                return Array.isArray(condition.value) && !condition.value.includes(tenantId);
            default:
                return false;
        }
    }

    private evaluateUserCondition(condition: PermissionCondition, request: PermissionRequest): boolean {
        const userId = request.userId;

        switch (condition.operator) {
            case 'equals':
                return userId === condition.value;
            case 'not_equals':
                return userId !== condition.value;
            case 'in':
                return Array.isArray(condition.value) && condition.value.includes(userId);
            case 'not_in':
                return Array.isArray(condition.value) && !condition.value.includes(userId);
            default:
                return false;
        }
    }

    private evaluateCustomCondition(_condition: PermissionCondition, _request: PermissionRequest): boolean {
        // This would be implemented with custom condition logic
        return true; // Placeholder
    }

    // Utility methods
    getUserEffectivePermissions(userRoles: string[], userPermissions: string[]): string[] {
        const effectivePermissions = new Set<string>(userPermissions);

        // Add role-based permissions
        userRoles.forEach(roleId => {
            const rolePermissions = this.getRolePermissions(roleId);
            rolePermissions.forEach(permission => effectivePermissions.add(permission));
        });

        return Array.from(effectivePermissions);
    }

    getPermissionsForResource(resource: string): Permission[] {
        return this.getAllPermissions().filter(permission =>
            permission.resource === '*' || permission.resource === resource
        );
    }

    getPermissionsForAction(action: string): Permission[] {
        return this.getAllPermissions().filter(permission =>
            permission.action === '*' || permission.action === action
        );
    }

    // Bulk operations
    bulkValidatePermissions(requests: PermissionRequest[], context: PermissionContext): PermissionResult[] {
        return requests.map(request => this.validatePermission(request, context));
    }

    // Analytics and reporting
    getPermissionAnalytics(): {
        totalPermissions: number;
        totalRoles: number;
        totalPolicies: number;
        totalTenants: number;
        permissionsByResource: Map<string, number>;
        permissionsByAction: Map<string, number>;
    } {
        const analytics = {
            totalPermissions: this.permissions.size,
            totalRoles: this.roles.size,
            totalPolicies: this.policies.size,
            totalTenants: this.tenantPermissions.size,
            permissionsByResource: new Map<string, number>(),
            permissionsByAction: new Map<string, number>(),
        };

        // Count permissions by resource
        this.permissions.forEach(permission => {
            const count = analytics.permissionsByResource.get(permission.resource) || 0;
            analytics.permissionsByResource.set(permission.resource, count + 1);
        });

        // Count permissions by action
        this.permissions.forEach(permission => {
            const count = analytics.permissionsByAction.get(permission.action) || 0;
            analytics.permissionsByAction.set(permission.action, count + 1);
        });

        return analytics;
    }
}
