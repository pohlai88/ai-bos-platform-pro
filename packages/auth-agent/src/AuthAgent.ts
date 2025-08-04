import { z } from 'zod';
import { HttpError } from '@ai-bos/shared-infrastructure';

/**
 * Authentication Payload Schema
 */
export const AuthPayloadSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  tenantId: z.string().uuid().optional(),
  role: z.enum(['admin', 'user', 'viewer']),
  permissions: z.array(z.string()).default([]),
  exp: z.number(),
  iat: z.number(),
});

export type AuthPayload = z.infer<typeof AuthPayloadSchema>;

/**
 * Authentication Result Schema
 */
export const AuthResultSchema = z.object({
  valid: z.boolean(),
  payload: AuthPayloadSchema.optional(),
  error: z.string().optional(),
});

export type AuthResult = z.infer<typeof AuthResultSchema>;

/**
 * Permission Set Schema
 */
export const PermissionSetSchema = z.object({
  tenantId: z.string().uuid(),
  permissions: z.array(z.string()),
  role: z.enum(['admin', 'user', 'viewer']),
  scopes: z.array(z.string()).default([]),
});

export type PermissionSet = z.infer<typeof PermissionSetSchema>;

/**
 * Resource Action Schema
 */
export const ResourceActionSchema = z.object({
  userId: z.string().uuid(),
  resource: z.string(),
  action: z.string(),
  tenantId: z.string().uuid().optional(),
  scope: z.enum(['read', 'write', 'admin']).optional(),
});

export type ResourceAction = z.infer<typeof ResourceActionSchema>;

/**
 * AuthAgent Class
 * Centralized authentication and authorization management
 */
export class AuthAgent {
  private readonly jwtSecret: string;
  private readonly tokenExpiry: number;
  private readonly refreshTokenExpiry: number;

  constructor(config: {
    jwtSecret: string;
    tokenExpiry?: number; // in seconds
    refreshTokenExpiry?: number; // in seconds
  }) {
    this.jwtSecret = config.jwtSecret;
    this.tokenExpiry = config.tokenExpiry || 3600; // 1 hour default
    this.refreshTokenExpiry = config.refreshTokenExpiry || 604800; // 7 days default
  }

  /**
   * Validate user permission for a specific resource and action
   */
  async validatePermission({
    userId,
    resource,
    action,
    tenantId,
    scope,
  }: {
    userId: string;
    resource: string; // e.g., "manifest:db:org_profile"
    action: string; // e.g., "edit", "read", "delete"
    tenantId?: string; // Multi-tenant support
    scope?: string; // "read", "write", "admin"
  }): Promise<boolean> {
    try {
      // Validate input parameters
      const validation = ResourceActionSchema.safeParse({
        userId,
        resource,
        action,
        tenantId,
        scope,
      });

      if (!validation.success) {
        throw HttpError.badRequest('Invalid permission validation parameters', {
          errors: validation.error.issues,
        });
      }

      // Get user permissions
      const permissions = await this.getTenantPermissions(tenantId || 'default');

      // Check if user has admin role
      if (permissions.role === 'admin') {
        return true;
      }

      // Check specific permission
      const requiredPermission = `${resource}:${action}`;
      const hasPermission = permissions.permissions.includes(requiredPermission);

      // Check scope if specified
      if (scope && !permissions.scopes.includes(scope)) {
        return false;
      }

      return hasPermission;
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Permission validation failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Generate JWT token
   */
  async generateJWT(payload: Omit<AuthPayload, 'exp' | 'iat'>): Promise<string> {
    try {
      const now = Math.floor(Date.now() / 1000);
      const tokenPayload: AuthPayload = {
        ...payload,
        exp: now + this.tokenExpiry,
        iat: now,
      };

      // In a real implementation, you would use a JWT library like jsonwebtoken
      // For now, we'll create a simple token structure
      const tokenData = {
        header: { alg: 'HS256', typ: 'JWT' },
        payload: tokenPayload,
      };

      // This is a placeholder - in production, use proper JWT signing
      return Buffer.from(JSON.stringify(tokenData)).toString('base64');
    } catch (error) {
      throw HttpError.internalServerError('Failed to generate JWT token', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Verify and decode JWT token
   */
  async verifyToken(token: string): Promise<AuthResult> {
    try {
      // In a real implementation, you would verify the JWT signature
      // For now, we'll decode the base64 token
      const decoded = JSON.parse(Buffer.from(token, 'base64').toString());

      // Validate the payload structure
      const validation = AuthPayloadSchema.safeParse(decoded.payload);

      if (!validation.success) {
        return {
          valid: false,
          error: 'Invalid token payload',
        };
      }

      const payload = validation.data;

      // Check if token is expired
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp < now) {
        return {
          valid: false,
          error: 'Token expired',
        };
      }

      return {
        valid: true,
        payload,
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Invalid token format',
      };
    }
  }

  /**
   * Refresh JWT token
   */
  async refreshToken(token: string): Promise<AuthResult> {
    try {
      const result = await this.verifyToken(token);

      if (!result.valid || !result.payload) {
        return {
          valid: false,
          error: 'Invalid refresh token',
        };
      }

      // Generate new token with same payload but new expiry
      const newToken = await this.generateJWT({
        userId: result.payload.userId,
        email: result.payload.email,
        tenantId: result.payload.tenantId,
        role: result.payload.role,
        permissions: result.payload.permissions,
      });

      // Return the new token payload
      return await this.verifyToken(newToken);
    } catch (error) {
      return {
        valid: false,
        error: 'Token refresh failed',
      };
    }
  }

  /**
   * Get tenant permissions
   */
  async getTenantPermissions(tenantId: string): Promise<PermissionSet> {
    try {
      // In a real implementation, this would query the database
      // For now, return a default permission set
      return {
        tenantId,
        permissions: ['manifest:read', 'user:read', 'dashboard:read'],
        role: 'user',
        scopes: ['read'],
      };
    } catch (error) {
      throw HttpError.internalServerError('Failed to get tenant permissions', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Revoke token (for logout)
   */
  async revokeToken(token: string): Promise<boolean> {
    try {
      // In a real implementation, you would add the token to a blacklist
      // or use Redis to track revoked tokens
      const result = await this.verifyToken(token);

      if (!result.valid) {
        return false;
      }

      // For now, just return true - in production, add to blacklist
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Create authentication middleware
   */
  createAuthMiddleware() {
    return async (request: Request): Promise<AuthPayload> => {
      const authHeader = request.headers.get('authorization');

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw HttpError.unauthorized('Missing or invalid authorization header');
      }

      const token = authHeader.substring(7);
      const result = await this.verifyToken(token);

      if (!result.valid || !result.payload) {
        throw HttpError.unauthorized(result.error || 'Invalid token');
      }

      return result.payload;
    };
  }

  /**
   * Create permission middleware
   */
  createPermissionMiddleware(resource: string, action: string) {
    return async (request: Request): Promise<void> => {
      const authPayload = await this.createAuthMiddleware()(request);

      const hasPermission = await this.validatePermission({
        userId: authPayload.userId,
        resource,
        action,
        tenantId: authPayload.tenantId,
      });

      if (!hasPermission) {
        throw HttpError.forbidden(`Insufficient permissions for ${resource}:${action}`);
      }
    };
  }
}
