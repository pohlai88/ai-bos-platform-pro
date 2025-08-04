import { Request, Response, NextFunction } from 'express';
import { AuthAgent, AuthPayload } from '@ai-bos/auth-agent';
import { HttpError } from '@ai-bos/shared-infrastructure';

/**
 * Extended Request interface with auth payload
 */
export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
  tenantId?: string;
}

/**
 * Auth middleware configuration
 */
export interface AuthMiddlewareConfig {
  jwtSecret: string;
  tokenExpiry?: number;
  refreshTokenExpiry?: number;
  requireAuth?: boolean;
  requirePermissions?: string[];
  requireRole?: 'admin' | 'user' | 'viewer';
}

/**
 * Create authentication middleware
 */
export function createAuthMiddleware(config: AuthMiddlewareConfig) {
  const authAgent = new AuthAgent({
    jwtSecret: config.jwtSecret,
    tokenExpiry: config.tokenExpiry,
    refreshTokenExpiry: config.refreshTokenExpiry,
  });

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        if (config.requireAuth) {
          throw HttpError.unauthorized('Missing or invalid authorization header');
        }
        return next();
      }

      const token = authHeader.substring(7);

      // Verify token
      const result = await authAgent.verifyToken(token);

      if (!result.valid || !result.payload) {
        if (config.requireAuth) {
          throw HttpError.unauthorized(result.error || 'Invalid token');
        }
        return next();
      }

      // Attach user to request
      req.user = result.payload;
      req.tenantId = result.payload.tenantId;

      // Check role requirements
      if (config.requireRole && result.payload.role !== config.requireRole) {
        throw HttpError.forbidden(
          `Insufficient role. Required: ${config.requireRole}, Got: ${result.payload.role}`
        );
      }

      // Check permission requirements
      if (config.requirePermissions && config.requirePermissions.length > 0) {
        const hasPermission = await authAgent.validatePermission({
          userId: result.payload.userId,
          resource: req.path,
          action: req.method.toLowerCase(),
          tenantId: result.payload.tenantId,
        });

        if (!hasPermission) {
          throw HttpError.forbidden('Insufficient permissions');
        }
      }

      next();
    } catch (error) {
      if (error instanceof HttpError) {
        next(error);
      } else {
        next(
          HttpError.internalServerError('Authentication failed', {
            originalError: error instanceof Error ? error.message : String(error),
          })
        );
      }
    }
  };
}

/**
 * Create permission middleware for specific resources
 */
export function createPermissionMiddleware(
  resource: string,
  action: string,
  config: AuthMiddlewareConfig
) {
  const authAgent = new AuthAgent({
    jwtSecret: config.jwtSecret,
    tokenExpiry: config.tokenExpiry,
    refreshTokenExpiry: config.refreshTokenExpiry,
  });

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw HttpError.unauthorized('Authentication required');
      }

      const hasPermission = await authAgent.validatePermission({
        userId: req.user.userId,
        resource,
        action,
        tenantId: req.user.tenantId,
      });

      if (!hasPermission) {
        throw HttpError.forbidden(`Insufficient permissions for ${resource}:${action}`);
      }

      next();
    } catch (error) {
      if (error instanceof HttpError) {
        next(error);
      } else {
        next(
          HttpError.internalServerError('Permission validation failed', {
            originalError: error instanceof Error ? error.message : String(error),
          })
        );
      }
    }
  };
}

/**
 * Create tenant isolation middleware
 */
export function createTenantMiddleware() {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.tenantId) {
        throw HttpError.badRequest('Tenant ID required');
      }

      // Ensure tenant ID is consistent across the request
      req.tenantId = req.user.tenantId;

      next();
    } catch (error) {
      if (error instanceof HttpError) {
        next(error);
      } else {
        next(
          HttpError.internalServerError('Tenant validation failed', {
            originalError: error instanceof Error ? error.message : String(error),
          })
        );
      }
    }
  };
}

/**
 * Create rate limiting middleware
 */
export function createRateLimitMiddleware(
  windowMs: number = 15 * 60 * 1000, // 15 minutes
  maxRequests: number = 100
) {
  const requests = new Map<string, { count: number; resetTime: number }>();

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const key = req.user?.userId || req.ip || 'anonymous';
      const now = Date.now();

      const userRequests = requests.get(key);

      if (!userRequests || now > userRequests.resetTime) {
        requests.set(key, { count: 1, resetTime: now + windowMs });
      } else {
        userRequests.count++;

        if (userRequests.count > maxRequests) {
          throw HttpError.tooManyRequests('Rate limit exceeded');
        }
      }

      next();
    } catch (error) {
      if (error instanceof HttpError) {
        next(error);
      } else {
        next(
          HttpError.internalServerError('Rate limiting failed', {
            originalError: error instanceof Error ? error.message : String(error),
          })
        );
      }
    }
  };
}

/**
 * Create request logging middleware
 */
export function createRequestLoggingMiddleware() {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    // Log request
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} - User: ${req.user?.userId || 'anonymous'}`
    );

    // Log response
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`
      );
    });

    next();
  };
}

/**
 * Create error handling middleware
 */
export function createErrorHandlingMiddleware() {
  return (error: Error, req: Request, res: Response, next: NextFunction) => {
    if (error instanceof HttpError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code,
        details: error.details,
        timestamp: error.timestamp,
        requestId: req.headers['x-request-id'] as string,
      });
    } else {
      console.error('Unhandled error:', error);

      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date().toISOString(),
        requestId: req.headers['x-request-id'] as string,
      });
    }
  };
}

/**
 * Create CORS middleware
 */
export function createCorsMiddleware(allowedOrigins: string[] = ['*']) {
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;

    if (allowedOrigins.includes('*') || (origin && allowedOrigins.includes(origin))) {
      res.header('Access-Control-Allow-Origin', origin || '*');
    }

    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Request-ID');
    res.header('Access-Control-Allow-Credentials', 'true');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
    } else {
      next();
    }
  };
}

/**
 * Create request ID middleware
 */
export function createRequestIdMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const requestId = (req.headers['x-request-id'] as string) || crypto.randomUUID();

    req.headers['x-request-id'] = requestId;
    res.header('X-Request-ID', requestId);

    next();
  };
}
