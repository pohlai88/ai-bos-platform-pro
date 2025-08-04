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
export declare class ConsoleTransport implements Transport {
  name: string;
  send(event: Event): Promise<void>;
}
export declare class FileTransport implements Transport {
  name: string;
  private filePath;
  constructor(filePath?: string);
  send(event: Event): Promise<void>;
}
export declare class HTTPTransport implements Transport {
  name: string;
  private endpoint;
  private headers;
  constructor(endpoint: string, headers?: Record<string, string>);
  send(event: Event): Promise<void>;
}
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
  interval: number;
  timeout: number;
}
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
