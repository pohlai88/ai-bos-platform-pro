// Telemetry System for AI-BOS
import { Event, Metric, TimeRange, Report, Transport } from './types';

export class Telemetry {
  private readonly transports: Transport[];
  private readonly throttleMap: Map<string, number> = new Map();
  private readonly sessionId: string;

  constructor(transports: Transport[]) {
    this.transports = transports;
    this.sessionId = this.generateSessionId();
  }

  trackEvent(event: Event, metadata: Record<string, unknown>): void {
    // Add sampling + throttling logic for production resilience
    const sampleRate = 0.1; // 10% sampling
    // Skip sampling in test environment
    if (process.env['NODE_ENV'] !== 'test' && Math.random() > sampleRate) return;

    const telemetryEvent = {
      ...event,
      metadata,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
    };

    // Throttle high-frequency metrics
    const eventKey = `${event.type}:${event.name}`;
    if (this.isThrottled(eventKey, 500)) return; // Skip duplicate metric for 500ms

    this.transports.forEach((transport) => {
      transport.send(telemetryEvent).catch((error) => {
        console.error('Telemetry transport error:', error);
      });
    });
  }

  private isThrottled(key: string, ms: number): boolean {
    const now = Date.now();
    const last = this.throttleMap.get(key) || 0;
    if (now - last < ms) return true;
    this.throttleMap.set(key, now);
    return false;
  }

  measurePerformance(operation: string, duration: number): void {
    this.trackEvent(
      {
        type: 'performance',
        name: operation,
        value: duration,
      },
      {
        operation,
        duration,
        unit: 'ms',
      }
    );
  }

  alertOnAnomaly(metric: Metric, threshold: number): void {
    if (metric.value > threshold) {
      this.trackEvent(
        {
          type: 'alert',
          name: 'anomaly_detected',
          value: metric.value,
        },
        {
          metric: metric.name,
          threshold,
          severity: 'high',
        }
      );
    }
  }

  async generateReport(timeframe: TimeRange): Promise<Report> {
    // Aggregate telemetry data for reporting
    const events = await this.getEvents(timeframe);

    return {
      timeframe,
      summary: {
        totalEvents: events.length,
        performanceMetrics: this.aggregatePerformanceMetrics(events),
        anomalyCount: events.filter((e) => e.type === 'alert').length,
        averageResponseTime: this.calculateAverageResponseTime(events),
      },
      details: events,
    };
  }

  private async getEvents(_timeframe: TimeRange): Promise<Event[]> {
    // This would typically query a database or storage system
    // For now, return empty array as placeholder
    return [];
  }

  private aggregatePerformanceMetrics(events: Event[]): Record<string, number> {
    const performanceEvents = events.filter((e) => e.type === 'performance');
    const metrics: Record<string, number[]> = {};

    performanceEvents.forEach((event) => {
      if (!metrics[event.name]) {
        metrics[event.name] = [];
      }
      metrics[event.name]!.push(event.value);
    });

    const aggregated: Record<string, number> = {};
    Object.entries(metrics).forEach(([name, values]) => {
      aggregated[name] = values.reduce((sum, val) => sum + val, 0) / values.length;
    });

    return aggregated;
  }

  private calculateAverageResponseTime(events: Event[]): number {
    const responseTimeEvents = events.filter(
      (e) => e.type === 'performance' && e.name.includes('response_time')
    );

    if (responseTimeEvents.length === 0) return 0;

    const totalTime = responseTimeEvents.reduce((sum, event) => sum + event.value, 0);
    return totalTime / responseTimeEvents.length;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getSessionId(): string {
    return this.sessionId;
  }

  // Health monitoring methods
  trackHealthCheck(
    service: string,
    status: 'healthy' | 'degraded' | 'unhealthy',
    details?: Record<string, unknown>
  ): void {
    this.trackEvent(
      {
        type: 'health',
        name: `${service}_health_check`,
        value: status === 'healthy' ? 1 : status === 'degraded' ? 0.5 : 0,
      },
      {
        service,
        status,
        details,
      }
    );
  }

  trackError(error: Error, context?: Record<string, unknown>): void {
    this.trackEvent(
      {
        type: 'error',
        name: 'application_error',
        value: 1,
      },
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack || '',
        },
        context,
      }
    );
  }

  trackUserAction(action: string, userId: string, metadata?: Record<string, unknown>): void {
    this.trackEvent(
      {
        type: 'user_action',
        name: action,
        value: 1,
      },
      {
        userId,
        ...metadata,
      }
    );
  }

  trackAIModelUsage(model: string, tokensUsed: number, processingTime: number, cost: number): void {
    this.trackEvent(
      {
        type: 'ai_usage',
        name: 'model_inference',
        value: tokensUsed,
      },
      {
        model,
        tokensUsed,
        processingTime,
        cost,
        tokensPerSecond: tokensUsed / (processingTime / 1000),
      }
    );
  }

  // Batch operations for efficiency
  trackBatch(events: Array<{ event: Event; metadata?: Record<string, unknown> }>): void {
    events.forEach(({ event, metadata }) => {
      this.trackEvent(event, metadata || {});
    });
  }

  // Cleanup method
  cleanup(): void {
    this.throttleMap.clear();
  }
}
