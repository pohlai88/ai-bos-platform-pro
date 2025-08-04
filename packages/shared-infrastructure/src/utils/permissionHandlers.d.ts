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
 * Safely checks permissions and handles edge cases
 */
export declare function checkPermission(
  user: PermissionUser | null | undefined,
  permission: PermissionCheck,
  options?: PermissionHandlerOptions
): PermissionResult;
/**
 * Execute a callback only if user has permission
 */
export declare function handleFeatureByPermission(
  user: PermissionUser | null | undefined,
  permission: PermissionCheck,
  callback: () => void,
  options?: PermissionHandlerOptions
): boolean;
/**
 * Return different values based on permission
 */
export declare function getValueByPermission<T>(
  user: PermissionUser | null | undefined,
  permission: PermissionCheck,
  allowedValue: T,
  deniedValue: T,
  options?: PermissionHandlerOptions
): T;
/**
 * Execute different callbacks based on permission
 */
export declare function handlePermissionWithCallbacks(
  user: PermissionUser | null | undefined,
  permission: PermissionCheck,
  onAllowed: () => void,
  onDenied: () => void,
  options?: PermissionHandlerOptions
): boolean;
/**
 * Check action permission for a specific resource
 */
export declare function checkActionPermission(
  user: PermissionUser | null | undefined,
  action: 'view' | 'create' | 'edit' | 'delete' | 'manage',
  resource: string,
  options?: PermissionHandlerOptions
): PermissionResult;
/**
 * Create a permission guard function
 */
export declare function createPermissionGuard(
  permission: PermissionCheck,
  options?: PermissionHandlerOptions
): (user: PermissionUser | null | undefined) => PermissionResult;
/**
 * Create an action guard function
 */
export declare function createActionGuard(
  action: 'view' | 'create' | 'edit' | 'delete' | 'manage',
  resource: string,
  options?: PermissionHandlerOptions
): (user: PermissionUser | null | undefined) => PermissionResult;
/**
 * Check multiple permissions and return all results
 */
export declare function checkMultiplePermissions(
  user: PermissionUser | null | undefined,
  permissions: PermissionCheck[],
  options?: PermissionHandlerOptions
): PermissionResult[];
/**
 * Check if user has all specified permissions
 */
export declare function hasAllPermissions(
  user: PermissionUser | null | undefined,
  permissions: PermissionCheck[],
  options?: PermissionHandlerOptions
): boolean;
/**
 * Check if user has any of the specified permissions
 */
export declare function hasAnyPermission(
  user: PermissionUser | null | undefined,
  permissions: PermissionCheck[],
  options?: PermissionHandlerOptions
): boolean;
