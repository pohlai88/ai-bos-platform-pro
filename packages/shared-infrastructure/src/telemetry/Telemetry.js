export class Telemetry {
  transports;
  throttleMap = new Map();
  sessionId;
  constructor(transports) {
    this.transports = transports;
    this.sessionId = this.generateSessionId();
  }
  trackEvent(event, metadata) {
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
  isThrottled(key, ms) {
    const now = Date.now();
    const last = this.throttleMap.get(key) || 0;
    if (now - last < ms) return true;
    this.throttleMap.set(key, now);
    return false;
  }
  measurePerformance(operation, duration) {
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
  alertOnAnomaly(metric, threshold) {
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
  async generateReport(timeframe) {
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
  async getEvents(_timeframe) {
    // This would typically query a database or storage system
    // For now, return empty array as placeholder
    return [];
  }
  aggregatePerformanceMetrics(events) {
    const performanceEvents = events.filter((e) => e.type === 'performance');
    const metrics = {};
    performanceEvents.forEach((event) => {
      if (!metrics[event.name]) {
        metrics[event.name] = [];
      }
      metrics[event.name].push(event.value);
    });
    const aggregated = {};
    Object.entries(metrics).forEach(([name, values]) => {
      aggregated[name] = values.reduce((sum, val) => sum + val, 0) / values.length;
    });
    return aggregated;
  }
  calculateAverageResponseTime(events) {
    const responseTimeEvents = events.filter(
      (e) => e.type === 'performance' && e.name.includes('response_time')
    );
    if (responseTimeEvents.length === 0) return 0;
    const totalTime = responseTimeEvents.reduce((sum, event) => sum + event.value, 0);
    return totalTime / responseTimeEvents.length;
  }
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  getSessionId() {
    return this.sessionId;
  }
  // Health monitoring methods
  trackHealthCheck(service, status, details) {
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
  trackError(error, context) {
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
  trackUserAction(action, userId, metadata) {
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
  trackAIModelUsage(model, tokensUsed, processingTime, cost) {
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
  trackBatch(events) {
    events.forEach(({ event, metadata }) => {
      this.trackEvent(event, metadata || {});
    });
  }
  // Cleanup method
  cleanup() {
    this.throttleMap.clear();
  }
}
//# sourceMappingURL=Telemetry.js.map
