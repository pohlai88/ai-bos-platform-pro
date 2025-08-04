import { HealthCheck, HealthStatus } from './types';
import { Telemetry } from './Telemetry';
export declare class HealthMonitor {
  private readonly checks;
  private readonly telemetry;
  private readonly intervals;
  constructor(telemetry: Telemetry);
  addHealthCheck(check: HealthCheck): void;
  removeHealthCheck(name: string): void;
  private startHealthCheck;
  runAllChecks(): Promise<HealthStatus[]>;
  getHealthSummary(): {
    healthy: number;
    degraded: number;
    unhealthy: number;
    total: number;
  };
  static createDatabaseHealthCheck(connectionString: string): HealthCheck;
  static createAPIConnectivityCheck(endpoint: string): HealthCheck;
  static createOllamaHealthCheck(): HealthCheck;
  static createMemoryUsageCheck(): HealthCheck;
  cleanup(): void;
}
