import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { AuthAgent } from '@ai-bos/auth-agent';
import { HttpError, validateRequest } from '@ai-bos/shared-infrastructure';
import { AuthenticatedRequest, createAuthMiddleware } from '../middleware/auth';

const router = Router();

// Validation schemas
const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenantId: z.string().uuid().optional(),
});

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  tenantId: z.string().uuid().optional(),
  role: z.enum(['admin', 'user', 'viewer']).default('user'),
});

const RefreshTokenSchema = z.object({
  refreshToken: z.string(),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(8),
});

// Initialize AuthAgent
const authAgent = new AuthAgent({
  jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  tokenExpiry: 3600, // 1 hour
  refreshTokenExpiry: 604800, // 7 days
});

/**
 * POST /auth/login
 * User login endpoint
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password, tenantId } = validateRequest(req, LoginSchema);

    // In a real implementation, you would validate credentials against database
    // For now, we'll create a mock user
    const mockUser = {
      userId: crypto.randomUUID(),
      email,
      tenantId: tenantId || crypto.randomUUID(),
      role: 'user' as const,
      permissions: ['read', 'write'],
    };

    // Generate JWT token
    const token = await authAgent.generateJWT(mockUser);

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: mockUser.userId,
          email: mockUser.email,
          role: mockUser.role,
          tenantId: mockUser.tenantId,
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw HttpError.internalServerError('Login failed', {
      originalError: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * POST /auth/register
 * User registration endpoint
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, tenantId, role } = validateRequest(req, RegisterSchema);

    // In a real implementation, you would create user in database
    // For now, we'll create a mock user
    const mockUser = {
      userId: crypto.randomUUID(),
      email,
      tenantId: tenantId || crypto.randomUUID(),
      role,
      permissions: ['read', 'write'],
    };

    // Generate JWT token
    const token = await authAgent.generateJWT(mockUser);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: mockUser.userId,
          email: mockUser.email,
          name,
          role: mockUser.role,
          tenantId: mockUser.tenantId,
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw HttpError.internalServerError('Registration failed', {
      originalError: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * POST /auth/refresh
 * Token refresh endpoint
 */
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = validateRequest(req, RefreshTokenSchema);

    const result = await authAgent.refreshToken(refreshToken);

    if (!result.valid || !result.payload) {
      throw HttpError.unauthorized('Invalid refresh token');
    }

    // Generate new token
    const newToken = await authAgent.generateJWT({
      userId: result.payload.userId,
      email: result.payload.email,
      tenantId: result.payload.tenantId,
      role: result.payload.role,
      permissions: result.payload.permissions,
    });

    res.json({
      success: true,
      data: {
        token: newToken,
        user: {
          id: result.payload.userId,
          email: result.payload.email,
          role: result.payload.role,
          tenantId: result.payload.tenantId,
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw HttpError.internalServerError('Token refresh failed', {
      originalError: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * POST /auth/logout
 * User logout endpoint
 */
router.post(
  '/logout',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        await authAgent.revokeToken(token);
      }

      res.json({
        success: true,
        message: 'Logged out successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Logout failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * GET /auth/me
 * Get current user profile
 */
router.get(
  '/me',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        throw HttpError.unauthorized('User not found');
      }

      res.json({
        success: true,
        data: {
          id: req.user.userId,
          email: req.user.email,
          role: req.user.role,
          tenantId: req.user.tenantId,
          permissions: req.user.permissions,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to get user profile', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * PUT /auth/change-password
 * Change user password
 */
router.put(
  '/change-password',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { currentPassword, newPassword } = validateRequest(req, ChangePasswordSchema);

      if (!req.user) {
        throw HttpError.unauthorized('User not found');
      }

      // In a real implementation, you would validate current password and update in database
      // For now, we'll just return success

      res.json({
        success: true,
        message: 'Password changed successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to change password', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * POST /auth/validate-token
 * Validate JWT token
 */
router.post('/validate-token', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw HttpError.unauthorized('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);
    const result = await authAgent.verifyToken(token);

    res.json({
      success: result.valid,
      data: result.valid
        ? {
            user: result.payload,
          }
        : null,
      error: result.error,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw HttpError.internalServerError('Token validation failed', {
      originalError: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;
