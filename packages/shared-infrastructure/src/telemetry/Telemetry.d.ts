import { Event, Metric, TimeRange, Report, Transport } from './types';
export declare class Telemetry {
  private readonly transports;
  private readonly throttleMap;
  private readonly sessionId;
  constructor(transports: Transport[]);
  trackEvent(event: Event, metadata: Record<string, unknown>): void;
  private isThrottled;
  measurePerformance(operation: string, duration: number): void;
  alertOnAnomaly(metric: Metric, threshold: number): void;
  generateReport(timeframe: TimeRange): Promise<Report>;
  private getEvents;
  private aggregatePerformanceMetrics;
  private calculateAverageResponseTime;
  private generateSessionId;
  getSessionId(): string;
  trackHealthCheck(
    service: string,
    status: 'healthy' | 'degraded' | 'unhealthy',
    details?: Record<string, unknown>
  ): void;
  trackError(error: Error, context?: Record<string, unknown>): void;
  trackUserAction(action: string, userId: string, metadata?: Record<string, unknown>): void;
  trackAIModelUsage(model: string, tokensUsed: number, processingTime: number, cost: number): void;
  trackBatch(
    events: Array<{
      event: Event;
      metadata?: Record<string, unknown>;
    }>
  ): void;
  cleanup(): void;
}
