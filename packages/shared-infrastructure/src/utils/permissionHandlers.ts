/**
 * Advanced Permission Handlers
 * Migrated from LegacyShare with improvements for AI-BOS
 */

export type PermissionCheck = string;

/**
 * User interface for permission checking
 */
export interface PermissionUser {
    id: string;
    role: string;
    email?: string;
    tenantId?: string;
    permissions?: string[];
}

/**
 * Permission check result with additional context
 */
export interface PermissionResult {
    allowed: boolean;
    permission: PermissionCheck;
    userRole: string;
    reason?: string;
    timestamp: Date;
}

/**
 * Permission handler options
 */
export interface PermissionHandlerOptions {
    logDenials?: boolean;
    logErrors?: boolean;
    throwOnError?: boolean;
    context?: Record<string, any>;
}

/**
 * Default permission handler options
 */
const DEFAULT_OPTIONS: PermissionHandlerOptions = {
    logDenials: true,
    logErrors: true,
    throwOnError: false,
    context: {}
};

/**
 * Safely checks permissions and handles edge cases
 */
export function checkPermission(
    user: PermissionUser | null | undefined,
    permission: PermissionCheck,
    options: PermissionHandlerOptions = {}
): PermissionResult {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const timestamp = new Date();

    try {
        // Validate inputs
        if (!user) {
            const result: PermissionResult = {
                allowed: false,
                permission,
                userRole: 'GUEST',
                reason: "No user provided",
                timestamp
            };

            if (opts.logDenials) {
                console.warn("Permission check failed: No user provided", {
                    permission,
                    context: opts.context
                });
            }

            return result;
        }

        if (!permission) {
            const result: PermissionResult = {
                allowed: false,
                permission,
                userRole: user.role,
                reason: "No permission specified",
                timestamp
            };

            if (opts.logDenials) {
                console.warn("Permission check failed: No permission specified", {
                    userRole: user.role,
                    context: opts.context
                });
            }

            return result;
        }

        // Check if user has explicit permissions
        if (user.permissions && user.permissions.includes(permission)) {
            return {
                allowed: true,
                permission,
                userRole: user.role,
                timestamp
            };
        }

        // Check role-based permissions
        const hasPermission = checkRolePermission(user.role, permission);

        const result: PermissionResult = {
            allowed: hasPermission,
            permission,
            userRole: user.role,
            ...(hasPermission ? {} : { reason: `Role ${user.role} does not have permission: ${permission}` }),
            timestamp
        };

        if (!hasPermission && opts.logDenials) {
            console.warn("Permission check failed", {
                userRole: user.role,
                permission,
                context: opts.context
            });
        }

        return result;

    } catch (error) {
        const errorResult: PermissionResult = {
            allowed: false,
            permission,
            userRole: user?.role || 'UNKNOWN',
            reason: `Error checking permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
            timestamp
        };

        if (opts.logErrors) {
            console.error("Permission check error", {
                error,
                userRole: user?.role,
                permission,
                context: opts.context
            });
        }

        if (opts.throwOnError) {
            throw error;
        }

        return errorResult;
    }
}

/**
 * Execute a callback only if user has permission
 */
export function handleFeatureByPermission(
    user: PermissionUser | null | undefined,
    permission: PermissionCheck,
    callback: () => void,
    options: PermissionHandlerOptions = {}
): boolean {
    const result = checkPermission(user, permission, options);

    if (result.allowed) {
        callback();
    }

    return result.allowed;
}

/**
 * Return different values based on permission
 */
export function getValueByPermission<T>(
    user: PermissionUser | null | undefined,
    permission: PermissionCheck,
    allowedValue: T,
    deniedValue: T,
    options: PermissionHandlerOptions = {}
): T {
    const result = checkPermission(user, permission, options);
    return result.allowed ? allowedValue : deniedValue;
}

/**
 * Execute different callbacks based on permission
 */
export function handlePermissionWithCallbacks(
    user: PermissionUser | null | undefined,
    permission: PermissionCheck,
    onAllowed: () => void,
    onDenied: () => void,
    options: PermissionHandlerOptions = {}
): boolean {
    const result = checkPermission(user, permission, options);

    if (result.allowed) {
        onAllowed();
    } else {
        onDenied();
    }

    return result.allowed;
}

/**
 * Check action permission for a specific resource
 */
export function checkActionPermission(
    user: PermissionUser | null | undefined,
    action: 'view' | 'create' | 'edit' | 'delete' | 'manage',
    resource: string,
    options: PermissionHandlerOptions = {}
): PermissionResult {
    const permission = `${action}:${resource}` as PermissionCheck;
    return checkPermission(user, permission, options);
}

/**
 * Create a permission guard function
 */
export function createPermissionGuard(
    permission: PermissionCheck,
    options: PermissionHandlerOptions = {}
) {
    return (user: PermissionUser | null | undefined) => {
        return checkPermission(user, permission, options);
    };
}

/**
 * Create an action guard function
 */
export function createActionGuard(
    action: 'view' | 'create' | 'edit' | 'delete' | 'manage',
    resource: string,
    options: PermissionHandlerOptions = {}
) {
    return (user: PermissionUser | null | undefined) => {
        return checkActionPermission(user, action, resource, options);
    };
}

/**
 * Check multiple permissions and return all results
 */
export function checkMultiplePermissions(
    user: PermissionUser | null | undefined,
    permissions: PermissionCheck[],
    options: PermissionHandlerOptions = {}
): PermissionResult[] {
    return permissions.map(permission =>
        checkPermission(user, permission, options)
    );
}

/**
 * Check if user has all specified permissions
 */
export function hasAllPermissions(
    user: PermissionUser | null | undefined,
    permissions: PermissionCheck[],
    options: PermissionHandlerOptions = {}
): boolean {
    const results = checkMultiplePermissions(user, permissions, options);
    return results.every(result => result.allowed);
}

/**
 * Check if user has any of the specified permissions
 */
export function hasAnyPermission(
    user: PermissionUser | null | undefined,
    permissions: PermissionCheck[],
    options: PermissionHandlerOptions = {}
): boolean {
    const results = checkMultiplePermissions(user, permissions, options);
    return results.some(result => result.allowed);
}

// Helper function to check role-based permissions
function checkRolePermission(role: string, permission: PermissionCheck): boolean {
    // Define role-based permissions
    const rolePermissions: Record<string, string[]> = {
        'admin': ['*'], // Admin has all permissions
        'owner': ['*'], // Owner has all permissions
        'manager': [
            'view:*',
            'create:*',
            'edit:*',
            'delete:*',
            'manage:users',
            'manage:content'
        ],
        'editor': [
            'view:*',
            'create:*',
            'edit:*'
        ],
        'viewer': [
            'view:*'
        ],
        'guest': [
            'view:public'
        ]
    };

    const permissions = rolePermissions[role] || [];

    // Check for wildcard permissions
    if (permissions.includes('*')) {
        return true;
    }

    // Check for specific permission
    if (permissions.includes(permission)) {
        return true;
    }

    // Check for resource-level permissions (e.g., 'view:*' matches 'view:users')
    const [action, resource] = permission.split(':');
    if (action && resource) {
        const wildcardPermission = `${action}:*`;
        if (permissions.includes(wildcardPermission)) {
            return true;
        }
    }

    return false;
}
