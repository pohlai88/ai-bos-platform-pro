// Telemetry Types for AI-BOS

export interface Event {
  type: 'performance' | 'error' | 'alert' | 'health' | 'user_action' | 'ai_usage';
  name: string;
  value: number;
  timestamp?: string;
  sessionId?: string;
}

export interface Metric {
  name: string;
  value: number;
  unit?: string;
  tags?: Record<string, string>;
}

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface Report {
  timeframe: TimeRange;
  summary: {
    totalEvents: number;
    performanceMetrics: Record<string, number>;
    anomalyCount: number;
    averageResponseTime: number;
  };
  details: Event[];
}

export interface Transport {
  send(event: Event): Promise<void>;
  name: string;
}

// Transport implementations
export class ConsoleTransport implements Transport {
  name = 'console';

  async send(event: Event): Promise<void> {
    console.log(`[Telemetry] ${event.type.toUpperCase()}: ${event.name} = ${event.value}`);
  }
}

export class FileTransport implements Transport {
  name = 'file';
  private filePath: string;

  constructor(filePath: string = './telemetry.log') {
    this.filePath = filePath;
  }

  async send(event: Event): Promise<void> {
    const fs = await import('fs/promises');
    const logEntry = `${new Date().toISOString()} - ${JSON.stringify(event)}\n`;
    await fs.appendFile(this.filePath, logEntry);
  }
}

export class HTTPTransport implements Transport {
  name = 'http';
  private endpoint: string;
  private headers: Record<string, string>;

  constructor(endpoint: string, headers: Record<string, string> = {}) {
    this.endpoint = endpoint;
    this.headers = {
      'Content-Type': 'application/json',
      ...headers,
    };
  }

  async send(event: Event): Promise<void> {
    await fetch(this.endpoint, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(event),
    });
  }
}

// Health check types
export interface HealthStatus {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  details?: Record<string, unknown>;
  responseTime?: number;
}

export interface HealthCheck {
  name: string;
  check: () => Promise<HealthStatus>;
  interval: number; // milliseconds
  timeout: number; // milliseconds
}

// Performance monitoring types
export interface PerformanceMetric {
  operation: string;
  duration: number;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface PerformanceThreshold {
  operation: string;
  warningThreshold: number;
  errorThreshold: number;
  unit: 'ms' | 's';
}

// Error tracking types
export interface ErrorEvent {
  error: Error;
  context?: Record<string, unknown>;
  userId?: string;
  sessionId?: string;
  timestamp: Date;
}

export interface ErrorSummary {
  errorType: string;
  count: number;
  lastOccurrence: Date;
  affectedUsers: string[];
}

// AI usage tracking types
export interface AIModelUsage {
  model: string;
  tokensUsed: number;
  processingTime: number;
  cost: number;
  userId: string;
  timestamp: Date;
  queryType?: string;
}

export interface AIModelMetrics {
  model: string;
  totalTokens: number;
  totalCost: number;
  averageProcessingTime: number;
  usageCount: number;
  lastUsed: Date;
}

// User action tracking types
export interface UserAction {
  action: string;
  userId: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
  sessionId?: string;
}

export interface UserActivitySummary {
  userId: string;
  totalActions: number;
  lastActivity: Date;
  mostUsedFeatures: string[];
  averageSessionDuration: number;
} 