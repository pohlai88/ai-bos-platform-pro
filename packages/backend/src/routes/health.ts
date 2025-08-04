import { Router, Request, Response } from 'express';
import { HealthCheckSchema } from '@ai-bos/shared-infrastructure';

const router = Router();

/**
 * GET /health
 * Basic health check endpoint
 */
router.get('/', (req: Request, res: Response) => {
  const healthCheck = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {
      api: {
        status: 'healthy',
        responseTime: Date.now() - req.startTime,
      },
      memory: {
        status: 'healthy',
        used: process.memoryUsage().heapUsed,
        total: process.memoryUsage().heapTotal,
        percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
      },
      uptime: {
        status: 'healthy',
        uptime: process.uptime(),
      },
    },
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    memory: {
      used: process.memoryUsage().heapUsed,
      total: process.memoryUsage().heapTotal,
      percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
    },
  };

  res.json(healthCheck);
});

/**
 * GET /health/detailed
 * Detailed health check with all system metrics
 */
router.get('/detailed', (req: Request, res: Response) => {
  const detailedHealthCheck = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {
      api: {
        status: 'healthy',
        responseTime: Date.now() - req.startTime,
        endpoint: req.path,
        method: req.method,
      },
      memory: {
        status: 'healthy',
        heapUsed: process.memoryUsage().heapUsed,
        heapTotal: process.memoryUsage().heapTotal,
        external: process.memoryUsage().external,
        rss: process.memoryUsage().rss,
        percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
      },
      cpu: {
        status: 'healthy',
        usage: process.cpuUsage(),
      },
      uptime: {
        status: 'healthy',
        uptime: process.uptime(),
        startTime: new Date(Date.now() - process.uptime() * 1000).toISOString(),
      },
      environment: {
        status: 'healthy',
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        pid: process.pid,
      },
    },
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    memory: {
      used: process.memoryUsage().heapUsed,
      total: process.memoryUsage().heapTotal,
      percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
    },
    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      pid: process.pid,
    },
  };

  res.json(detailedHealthCheck);
});

/**
 * GET /health/ready
 * Readiness probe endpoint
 */
router.get('/ready', (req: Request, res: Response) => {
  // In a real implementation, you would check database connections, external services, etc.
  const readinessCheck = {
    status: 'ready',
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        status: 'ready',
        // Add database connection check here
      },
      auth: {
        status: 'ready',
        // Add auth service check here
      },
      ai: {
        status: 'ready',
        // Add AI service check here
      },
    },
  };

  res.json(readinessCheck);
});

/**
 * GET /health/live
 * Liveness probe endpoint
 */
router.get('/live', (req: Request, res: Response) => {
  const livenessCheck = {
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      used: process.memoryUsage().heapUsed,
      total: process.memoryUsage().heapTotal,
      percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
    },
  };

  res.json(livenessCheck);
});

/**
 * GET /health/metrics
 * Prometheus-style metrics endpoint
 */
router.get('/metrics', (req: Request, res: Response) => {
  const metrics = [
    `# HELP nodejs_heap_size_total_bytes Process heap size from Node.js in bytes.`,
    `# TYPE nodejs_heap_size_total_bytes gauge`,
    `nodejs_heap_size_total_bytes ${process.memoryUsage().heapTotal}`,
    '',
    `# HELP nodejs_heap_size_used_bytes Process heap size used from Node.js in bytes.`,
    `# TYPE nodejs_heap_size_used_bytes gauge`,
    `nodejs_heap_size_used_bytes ${process.memoryUsage().heapUsed}`,
    '',
    `# HELP nodejs_heap_size_external_bytes Process heap size external from Node.js in bytes.`,
    `# TYPE nodejs_heap_size_external_bytes gauge`,
    `nodejs_heap_size_external_bytes ${process.memoryUsage().external}`,
    '',
    `# HELP nodejs_heap_size_rss_bytes Process heap size rss from Node.js in bytes.`,
    `# TYPE nodejs_heap_size_rss_bytes gauge`,
    `nodejs_heap_size_rss_bytes ${process.memoryUsage().rss}`,
    '',
    `# HELP nodejs_process_cpu_usage_percent Process CPU usage from Node.js in percent.`,
    `# TYPE nodejs_process_cpu_usage_percent gauge`,
    `nodejs_process_cpu_usage_percent 0`, // Placeholder - would need actual CPU monitoring
    '',
    `# HELP nodejs_process_uptime_seconds Process uptime from Node.js in seconds.`,
    `# TYPE nodejs_process_uptime_seconds gauge`,
    `nodejs_process_uptime_seconds ${process.uptime()}`,
    '',
    `# HELP http_requests_total Total number of HTTP requests.`,
    `# TYPE http_requests_total counter`,
    `http_requests_total 0`, // Placeholder - would need request counting
    '',
    `# HELP http_request_duration_seconds Duration of HTTP requests in seconds.`,
    `# TYPE http_request_duration_seconds histogram`,
    `http_request_duration_seconds 0`, // Placeholder - would need request timing
  ].join('\n');

  res.set('Content-Type', 'text/plain');
  res.send(metrics);
});

/**
 * GET /health/info
 * System information endpoint
 */
router.get('/info', (req: Request, res: Response) => {
  const systemInfo = {
    application: {
      name: 'AI-BOS Backend',
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      pid: process.pid,
      uptime: process.uptime(),
      startTime: new Date(Date.now() - process.uptime() * 1000).toISOString(),
    },
    memory: {
      heapUsed: process.memoryUsage().heapUsed,
      heapTotal: process.memoryUsage().heapTotal,
      external: process.memoryUsage().external,
      rss: process.memoryUsage().rss,
      percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
    },
    cpu: {
      usage: process.cpuUsage(),
    },
    environment: {
      NODE_ENV: process.env.NODE_ENV,
      PORT: process.env.PORT,
      JWT_SECRET: process.env.JWT_SECRET ? '[REDACTED]' : undefined,
    },
    timestamp: new Date().toISOString(),
  };

  res.json(systemInfo);
});

export default router;
