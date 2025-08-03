// Health Monitor for AI-BOS
import { HealthCheck, HealthStatus } from './types';
import { Telemetry } from './Telemetry';

export class HealthMonitor {
  private readonly checks: Map<string, HealthCheck> = new Map();
  private readonly telemetry: Telemetry;
  private readonly intervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(telemetry: Telemetry) {
    this.telemetry = telemetry;
  }

  addHealthCheck(check: HealthCheck): void {
    this.checks.set(check.name, check);
    this.startHealthCheck(check);
  }

  removeHealthCheck(name: string): void {
    const interval = this.intervals.get(name);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(name);
    }
    this.checks.delete(name);
  }

  private startHealthCheck(check: HealthCheck): void {
    const interval = setInterval(async () => {
      try {
        const status = await Promise.race([
          check.check(),
          new Promise<HealthStatus>((_, reject) =>
            setTimeout(() => reject(new Error('Health check timeout')), check.timeout)
          )
        ]);

        this.telemetry.trackHealthCheck(
          status.service,
          status.status,
          status.details
        );

        if (status.responseTime) {
          this.telemetry.measurePerformance(
            `${check.name}_response_time`,
            status.responseTime
          );
        }

      } catch (error) {
        this.telemetry.trackHealthCheck(
          check.name,
          'unhealthy',
          { error: error instanceof Error ? error.message : 'Unknown error' }
        );
        this.telemetry.trackError(
          error instanceof Error ? error : new Error('Health check failed'),
          { checkName: check.name }
        );
      }
    }, check.interval);

    this.intervals.set(check.name, interval);
  }

  async runAllChecks(): Promise<HealthStatus[]> {
    const results: HealthStatus[] = [];

    for (const check of this.checks.values()) {
      try {
        const status = await check.check();
        results.push(status);
      } catch (error) {
        results.push({
          service: check.name,
          status: 'unhealthy',
          timestamp: new Date(),
          details: { error: error instanceof Error ? error.message : 'Unknown error' }
        });
      }
    }

    return results;
  }

  getHealthSummary(): { healthy: number; degraded: number; unhealthy: number; total: number } {
    const summary = { healthy: 0, degraded: 0, unhealthy: 0, total: this.checks.size };

    // This would typically query recent health check results
    // For now, return placeholder data
    return summary;
  }

  // Built-in health checks
  static createDatabaseHealthCheck(connectionString: string): HealthCheck {
    return {
      name: 'database',
      interval: 30000, // 30 seconds
      timeout: 5000,   // 5 seconds
      check: async (): Promise<HealthStatus> => {
        const startTime = Date.now();

        try {
          // This would be a real database connection test
          // For now, simulate a healthy database
          await new Promise(resolve => setTimeout(resolve, 100));

          const responseTime = Date.now() - startTime;

          return {
            service: 'database',
            status: 'healthy',
            timestamp: new Date(),
            responseTime,
            details: {
              connectionString: connectionString.replace(/\/\/.*@/, '//***:***@'), // Hide credentials
              responseTime
            }
          };
        } catch (error) {
          return {
            service: 'database',
            status: 'unhealthy',
            timestamp: new Date(),
            details: { error: error instanceof Error ? error.message : 'Unknown error' }
          };
        }
      }
    };
  }

  static createAPIConnectivityCheck(endpoint: string): HealthCheck {
    return {
      name: 'api_connectivity',
      interval: 60000, // 1 minute
      timeout: 10000,  // 10 seconds
      check: async (): Promise<HealthStatus> => {
        const startTime = Date.now();

        try {
          const response = await fetch(endpoint, {
            method: 'GET',
            signal: AbortSignal.timeout(10000)
          });

          const responseTime = Date.now() - startTime;
          const status = response.ok ? 'healthy' : 'degraded';

          return {
            service: 'api_connectivity',
            status,
            timestamp: new Date(),
            responseTime,
            details: {
              endpoint,
              statusCode: response.status,
              responseTime
            }
          };
        } catch (error) {
          return {
            service: 'api_connectivity',
            status: 'unhealthy',
            timestamp: new Date(),
            details: {
              endpoint,
              error: error instanceof Error ? error.message : 'Unknown error'
            }
          };
        }
      }
    };
  }

  static createOllamaHealthCheck(): HealthCheck {
    return {
      name: 'ollama_service',
      interval: 30000, // 30 seconds
      timeout: 5000,   // 5 seconds
      check: async (): Promise<HealthStatus> => {
        const startTime = Date.now();

        try {
          const response = await fetch('http://localhost:11434/api/tags', {
            method: 'GET',
            signal: AbortSignal.timeout(5000)
          });

          const responseTime = Date.now() - startTime;

          if (!response.ok) {
            return {
              service: 'ollama_service',
              status: 'degraded',
              timestamp: new Date(),
              responseTime,
              details: {
                statusCode: response.status,
                responseTime
              }
            };
          }

          const data = await response.json();
          const modelCount = data.models?.length || 0;

          return {
            service: 'ollama_service',
            status: 'healthy',
            timestamp: new Date(),
            responseTime,
            details: {
              modelCount,
              responseTime,
              models: data.models?.map((m: any) => m.name) || []
            }
          };
        } catch (error) {
          return {
            service: 'ollama_service',
            status: 'unhealthy',
            timestamp: new Date(),
            details: {
              error: error instanceof Error ? error.message : 'Unknown error'
            }
          };
        }
      }
    };
  }

  static createMemoryUsageCheck(): HealthCheck {
    return {
      name: 'memory_usage',
      interval: 60000, // 1 minute
      timeout: 1000,   // 1 second
      check: async (): Promise<HealthStatus> => {
        const startTime = Date.now();

        try {
          const memUsage = process.memoryUsage();
          const responseTime = Date.now() - startTime;

          // Calculate memory usage percentage (rough estimate)
          const totalMemory = memUsage.heapTotal + memUsage.external;
          const usedMemory = memUsage.heapUsed + memUsage.external;
          const memoryUsagePercent = (usedMemory / totalMemory) * 100;

          let status: 'healthy' | 'degraded' | 'unhealthy';
          if (memoryUsagePercent < 70) {
            status = 'healthy';
          } else if (memoryUsagePercent < 90) {
            status = 'degraded';
          } else {
            status = 'unhealthy';
          }

          return {
            service: 'memory_usage',
            status,
            timestamp: new Date(),
            responseTime,
            details: {
              memoryUsagePercent: Math.round(memoryUsagePercent * 100) / 100,
              heapUsed: memUsage.heapUsed,
              heapTotal: memUsage.heapTotal,
              external: memUsage.external,
              responseTime
            }
          };
        } catch (error) {
          return {
            service: 'memory_usage',
            status: 'unhealthy',
            timestamp: new Date(),
            details: {
              error: error instanceof Error ? error.message : 'Unknown error'
            }
          };
        }
      }
    };
  }

  cleanup(): void {
    for (const interval of this.intervals.values()) {
      clearInterval(interval);
    }
    this.intervals.clear();
    this.checks.clear();
  }
}
