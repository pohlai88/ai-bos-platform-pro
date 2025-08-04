import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import {
  createRequestIdMiddleware,
  createRequestLoggingMiddleware,
  createCorsMiddleware,
  createErrorHandlingMiddleware,
  createRateLimitMiddleware,
} from './middleware/auth';
import authRoutes from './routes/auth';
import aiGovernanceRoutes from './routes/ai-governance';
import healthRoutes from './routes/health';

/**
 * Create Express application
 */
export function createApp() {
  const app = express();

  // Security middleware
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
    })
  );

  // Compression middleware
  app.use(compression());

  // Request parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Custom middleware
  app.use(createRequestIdMiddleware());
  app.use(createRequestLoggingMiddleware());
  app.use(createCorsMiddleware(['http://localhost:3000', 'https://aibos.com']));
  app.use(createRateLimitMiddleware(15 * 60 * 1000, 100)); // 100 requests per 15 minutes

  // Add start time to request for timing
  app.use((req, res, next) => {
    (req as any).startTime = Date.now();
    next();
  });

  // Health check routes (no auth required)
  app.use('/health', healthRoutes);

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/ai', aiGovernanceRoutes);

  // API documentation route
  app.get('/api/docs', (req, res) => {
    res.json({
      success: true,
      data: {
        name: 'AI-BOS API',
        version: '1.0.0',
        description: 'AI-BOS Platform API Documentation',
        endpoints: {
          auth: {
            'POST /api/auth/login': 'User login',
            'POST /api/auth/register': 'User registration',
            'POST /api/auth/refresh': 'Refresh JWT token',
            'POST /api/auth/logout': 'User logout',
            'GET /api/auth/me': 'Get current user profile',
            'PUT /api/auth/change-password': 'Change user password',
            'POST /api/auth/validate-token': 'Validate JWT token',
          },
          ai: {
            'POST /api/ai/query': 'Process AI query with governance',
            'POST /api/ai/validate-response': 'Validate AI response',
            'GET /api/ai/audit-logs': 'Get audit logs',
            'GET /api/ai/governance-stats': 'Get governance statistics',
            'PUT /api/ai/validation-rules': 'Update validation rules',
            'GET /api/ai/validation-rules': 'Get validation rules',
            'PUT /api/ai/audit-settings': 'Update audit settings',
            'GET /api/ai/audit-settings': 'Get audit settings',
          },
          health: {
            'GET /health': 'Basic health check',
            'GET /health/detailed': 'Detailed health check',
            'GET /health/ready': 'Readiness probe',
            'GET /health/live': 'Liveness probe',
            'GET /health/metrics': 'Prometheus metrics',
            'GET /health/info': 'System information',
          },
        },
        authentication: {
          type: 'Bearer Token',
          header: 'Authorization: Bearer <token>',
        },
        rateLimiting: {
          limit: '100 requests per 15 minutes',
          headers: 'X-RateLimit-*',
        },
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Root endpoint
  app.get('/', (req, res) => {
    res.json({
      success: true,
      data: {
        name: 'AI-BOS Platform',
        version: '1.0.0',
        description: 'AI-BOS Platform Backend API',
        status: 'running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
      },
    });
  });

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({
      success: false,
      error: 'Endpoint not found',
      path: req.originalUrl,
      method: req.method,
      timestamp: new Date().toISOString(),
    });
  });

  // Error handling middleware (must be last)
  app.use(createErrorHandlingMiddleware());

  return app;
}

/**
 * Start the server
 */
export function startServer(port: number = 3001) {
  const app = createApp();

  const server = app.listen(port, () => {
    console.log(`🚀 AI-BOS Backend server running on port ${port}`);
    console.log(`📊 Health check: http://localhost:${port}/health`);
    console.log(`📚 API docs: http://localhost:${port}/api/docs`);
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => {
      console.log('Process terminated');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    server.close(() => {
      console.log('Process terminated');
      process.exit(0);
    });
  });

  return server;
}

// Start server if this file is run directly
if (require.main === module) {
  const port = parseInt(process.env.PORT || '3001', 10);
  startServer(port);
}
