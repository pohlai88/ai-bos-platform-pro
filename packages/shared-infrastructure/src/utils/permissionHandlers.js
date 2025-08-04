/**
 * Advanced Permission Handlers
 * Migrated from LegacyShare with improvements for AI-BOS
 */
/**
 * Default permission handler options
 */
const DEFAULT_OPTIONS = {
  logDenials: true,
  logErrors: true,
  throwOnError: false,
  context: {},
};
/**
 * Safely checks permissions and handles edge cases
 */
export function checkPermission(user, permission, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const timestamp = new Date();
  try {
    // Validate inputs
    if (!user) {
      const result = {
        allowed: false,
        permission,
        userRole: 'GUEST',
        reason: 'No user provided',
        timestamp,
      };
      if (opts.logDenials) {
        console.warn('Permission check failed: No user provided', {
          permission,
          context: opts.context,
        });
      }
      return result;
    }
    if (!permission) {
      const result = {
        allowed: false,
        permission,
        userRole: user.role,
        reason: 'No permission specified',
        timestamp,
      };
      if (opts.logDenials) {
        console.warn('Permission check failed: No permission specified', {
          userRole: user.role,
          context: opts.context,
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
        timestamp,
      };
    }
    // Check role-based permissions
    const hasPermission = checkRolePermission(user.role, permission);
    const result = {
      allowed: hasPermission,
      permission,
      userRole: user.role,
      ...(hasPermission
        ? {}
        : { reason: `Role ${user.role} does not have permission: ${permission}` }),
      timestamp,
    };
    if (!hasPermission && opts.logDenials) {
      console.warn('Permission check failed', {
        userRole: user.role,
        permission,
        context: opts.context,
      });
    }
    return result;
  } catch (error) {
    const errorResult = {
      allowed: false,
      permission,
      userRole: user?.role || 'UNKNOWN',
      reason: `Error checking permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      timestamp,
    };
    if (opts.logErrors) {
      console.error('Permission check error', {
        error,
        userRole: user?.role,
        permission,
        context: opts.context,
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
export function handleFeatureByPermission(user, permission, callback, options = {}) {
  const result = checkPermission(user, permission, options);
  if (result.allowed) {
    callback();
  }
  return result.allowed;
}
/**
 * Return different values based on permission
 */
export function getValueByPermission(user, permission, allowedValue, deniedValue, options = {}) {
  const result = checkPermission(user, permission, options);
  return result.allowed ? allowedValue : deniedValue;
}
/**
 * Execute different callbacks based on permission
 */
export function handlePermissionWithCallbacks(user, permission, onAllowed, onDenied, options = {}) {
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
export function checkActionPermission(user, action, resource, options = {}) {
  const permission = `${action}:${resource}`;
  return checkPermission(user, permission, options);
}
/**
 * Create a permission guard function
 */
export function createPermissionGuard(permission, options = {}) {
  return (user) => {
    return checkPermission(user, permission, options);
  };
}
/**
 * Create an action guard function
 */
export function createActionGuard(action, resource, options = {}) {
  return (user) => {
    return checkActionPermission(user, action, resource, options);
  };
}
/**
 * Check multiple permissions and return all results
 */
export function checkMultiplePermissions(user, permissions, options = {}) {
  return permissions.map((permission) => checkPermission(user, permission, options));
}
/**
 * Check if user has all specified permissions
 */
export function hasAllPermissions(user, permissions, options = {}) {
  const results = checkMultiplePermissions(user, permissions, options);
  return results.every((result) => result.allowed);
}
/**
 * Check if user has any of the specified permissions
 */
export function hasAnyPermission(user, permissions, options = {}) {
  const results = checkMultiplePermissions(user, permissions, options);
  return results.some((result) => result.allowed);
}
// Helper function to check role-based permissions
function checkRolePermission(role, permission) {
  // Define role-based permissions
  const rolePermissions = {
    admin: ['*'], // Admin has all permissions
    owner: ['*'], // Owner has all permissions
    manager: ['view:*', 'create:*', 'edit:*', 'delete:*', 'manage:users', 'manage:content'],
    editor: ['view:*', 'create:*', 'edit:*'],
    viewer: ['view:*'],
    guest: ['view:public'],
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
//# sourceMappingURL=permissionHandlers.js.map
