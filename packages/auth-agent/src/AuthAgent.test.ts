import { describe, it, expect, beforeEach } from 'vitest';
import { AuthAgent, AuthPayloadSchema } from './AuthAgent';
import { HttpError } from '@ai-bos/shared-infrastructure';

describe('AuthAgent', () => {
  let authAgent: AuthAgent;

  beforeEach(() => {
    authAgent = new AuthAgent({
      jwtSecret: 'test-secret-key',
      tokenExpiry: 3600,
      refreshTokenExpiry: 604800,
    });
  });

  describe('validatePermission', () => {
    it('should validate admin permissions correctly', async () => {
      // Mock getTenantPermissions to return admin role
      jest.spyOn(authAgent as any, 'getTenantPermissions').mockResolvedValue({
        tenantId: 'test-tenant',
        permissions: [],
        role: 'admin',
        scopes: ['read', 'write', 'admin'],
      });

      const result = await authAgent.validatePermission({
        userId: 'test-user',
        resource: 'manifest:db:org_profile',
        action: 'edit',
        tenantId: 'test-tenant',
      });

      expect(result).toBe(true);
    });

    it('should validate specific permissions correctly', async () => {
      // Mock getTenantPermissions to return specific permissions
      jest.spyOn(authAgent as any, 'getTenantPermissions').mockResolvedValue({
        tenantId: 'test-tenant',
        permissions: ['manifest:read', 'user:read'],
        role: 'user',
        scopes: ['read'],
      });

      const result = await authAgent.validatePermission({
        userId: 'test-user',
        resource: 'manifest',
        action: 'read',
        tenantId: 'test-tenant',
      });

      expect(result).toBe(true);
    });

    it('should reject invalid permissions', async () => {
      // Mock getTenantPermissions to return limited permissions
      jest.spyOn(authAgent as any, 'getTenantPermissions').mockResolvedValue({
        tenantId: 'test-tenant',
        permissions: ['manifest:read'],
        role: 'user',
        scopes: ['read'],
      });

      const result = await authAgent.validatePermission({
        userId: 'test-user',
        resource: 'manifest',
        action: 'write',
        tenantId: 'test-tenant',
      });

      expect(result).toBe(false);
    });

    it('should validate scope correctly', async () => {
      // Mock getTenantPermissions to return specific scopes
      jest.spyOn(authAgent as any, 'getTenantPermissions').mockResolvedValue({
        tenantId: 'test-tenant',
        permissions: ['manifest:read'],
        role: 'user',
        scopes: ['read'],
      });

      const result = await authAgent.validatePermission({
        userId: 'test-user',
        resource: 'manifest',
        action: 'read',
        tenantId: 'test-tenant',
        scope: 'read',
      });

      expect(result).toBe(true);
    });

    it('should reject invalid scope', async () => {
      // Mock getTenantPermissions to return limited scopes
      jest.spyOn(authAgent as any, 'getTenantPermissions').mockResolvedValue({
        tenantId: 'test-tenant',
        permissions: ['manifest:read'],
        role: 'user',
        scopes: ['read'],
      });

      const result = await authAgent.validatePermission({
        userId: 'test-user',
        resource: 'manifest',
        action: 'read',
        tenantId: 'test-tenant',
        scope: 'write',
      });

      expect(result).toBe(false);
    });

    it('should throw error for invalid parameters', async () => {
      await expect(
        authAgent.validatePermission({
          userId: 'invalid-uuid',
          resource: '',
          action: '',
        })
      ).rejects.toThrow(HttpError);
    });
  });

  describe('generateJWT', () => {
    it('should generate valid JWT token', async () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        tenantId: '123e4567-e89b-12d3-a456-426614174001',
        role: 'user' as const,
        permissions: ['read'],
      };

      const token = await authAgent.generateJWT(payload);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should include expiry and issued at times', async () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user' as const,
        permissions: ['read'],
      };

      const token = await authAgent.generateJWT(payload);
      const decoded = JSON.parse(Buffer.from(token, 'base64').toString());

      expect(decoded.payload.exp).toBeDefined();
      expect(decoded.payload.iat).toBeDefined();
      expect(decoded.payload.exp).toBeGreaterThan(decoded.payload.iat);
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', async () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user' as const,
        permissions: ['read'],
      };

      const token = await authAgent.generateJWT(payload);
      const result = await authAgent.verifyToken(token);

      expect(result.valid).toBe(true);
      expect(result.payload).toBeDefined();
      expect(result.payload?.userId).toBe(payload.userId);
      expect(result.payload?.email).toBe(payload.email);
    });

    it('should reject expired token', async () => {
      // Create a token with past expiry
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user' as const,
        permissions: ['read'],
        exp: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
        iat: Math.floor(Date.now() / 1000) - 7200, // 2 hours ago
      };

      const tokenData = {
        header: { alg: 'HS256', typ: 'JWT' },
        payload,
      };

      const token = Buffer.from(JSON.stringify(tokenData)).toString('base64');
      const result = await authAgent.verifyToken(token);

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Token expired');
    });

    it('should reject invalid token format', async () => {
      const result = await authAgent.verifyToken('invalid-token');

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid token format');
    });
  });

  describe('refreshToken', () => {
    it('should refresh valid token', async () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user' as const,
        permissions: ['read'],
      };

      const token = await authAgent.generateJWT(payload);
      const result = await authAgent.refreshToken(token);

      expect(result.valid).toBe(true);
      expect(result.payload).toBeDefined();
      expect(result.payload?.userId).toBe(payload.userId);
    });

    it('should reject invalid refresh token', async () => {
      const result = await authAgent.refreshToken('invalid-token');

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid refresh token');
    });
  });

  describe('getTenantPermissions', () => {
    it('should return default permissions', async () => {
      const permissions = await authAgent.getTenantPermissions('test-tenant');

      expect(permissions.tenantId).toBe('test-tenant');
      expect(permissions.permissions).toContain('manifest:read');
      expect(permissions.permissions).toContain('user:read');
      expect(permissions.permissions).toContain('dashboard:read');
      expect(permissions.role).toBe('user');
      expect(permissions.scopes).toContain('read');
    });
  });

  describe('revokeToken', () => {
    it('should revoke valid token', async () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user' as const,
        permissions: ['read'],
      };

      const token = await authAgent.generateJWT(payload);
      const result = await authAgent.revokeToken(token);

      expect(result).toBe(true);
    });

    it('should return false for invalid token', async () => {
      const result = await authAgent.revokeToken('invalid-token');

      expect(result).toBe(false);
    });
  });

  describe('middleware creation', () => {
    it('should create auth middleware', () => {
      const middleware = authAgent.createAuthMiddleware();
      expect(typeof middleware).toBe('function');
    });

    it('should create permission middleware', () => {
      const middleware = authAgent.createPermissionMiddleware('manifest', 'read');
      expect(typeof middleware).toBe('function');
    });
  });

  describe('schema validation', () => {
    it('should validate AuthPayload schema', () => {
      const validPayload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user' as const,
        permissions: ['read'],
        exp: Math.floor(Date.now() / 1000) + 3600,
        iat: Math.floor(Date.now() / 1000),
      };

      const result = AuthPayloadSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it('should reject invalid AuthPayload', () => {
      const invalidPayload = {
        userId: 'invalid-uuid',
        email: 'invalid-email',
        role: 'invalid-role',
        permissions: 'not-an-array',
      };

      const result = AuthPayloadSchema.safeParse(invalidPayload);
      expect(result.success).toBe(false);
    });
  });
});
