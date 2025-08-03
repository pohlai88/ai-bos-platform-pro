export interface Query {
    id: string;
    text: string;
    context?: Record<string, unknown>;
    userId?: string;
    tenantId?: string;
    sessionId?: string;
    requestMetadata?: RequestMetadata;
}

export interface RequestMetadata {
    ipAddress?: string;
    userAgent?: string;
    deviceType?: string;
    timestamp: Date;
    requestId: string;
    source: 'api' | 'web' | 'mobile' | 'cli';
    priority: 'low' | 'normal' | 'high' | 'urgent';
}

export interface Response {
    id: string;
    content: string;
    confidence: number;
    model: string;
    metadata?: Record<string, unknown>;
    cost?: CostInfo;
    processingTime?: number;
    tokensUsed?: TokenUsage;
}

export interface CostInfo {
    inputCost: number;
    outputCost: number;
    totalCost: number;
    currency: string;
    model: string;
    timestamp: Date;
}

export interface TokenUsage {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    model: string;
}

export interface ValidationRules {
    maxLength?: number;
    minConfidence?: number;
    allowedModels?: string[];
    contentFilters?: string[];
    costLimits?: CostLimits;
    rateLimits?: RateLimits;
    contentPolicies?: ContentPolicy[];
}

export interface CostLimits {
    maxCostPerRequest: number;
    maxCostPerHour: number;
    maxCostPerDay: number;
    maxCostPerMonth: number;
    currency: string;
}

export interface RateLimits {
    maxRequestsPerMinute: number;
    maxRequestsPerHour: number;
    maxRequestsPerDay: number;
    maxConcurrentRequests: number;
}

export interface ContentPolicy {
    id: string;
    name: string;
    type: 'block' | 'flag' | 'modify';
    rules: ContentRule[];
    priority: number;
}

export interface ContentRule {
    field: 'input' | 'output' | 'both';
    condition: 'contains' | 'regex' | 'length' | 'sentiment';
    value: string | number;
    action: 'block' | 'flag' | 'modify' | 'log';
}

export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
    costValidation?: CostValidationResult;
    rateLimitValidation?: RateLimitValidationResult;
    contentValidation?: ContentValidationResult;
}

export interface CostValidationResult {
    withinLimits: boolean;
    currentCost: number;
    limitExceeded?: string;
    remainingBudget?: number;
}

export interface RateLimitValidationResult {
    withinLimits: boolean;
    currentUsage: number;
    limitExceeded?: string;
    resetTime?: Date;
}

export interface ContentValidationResult {
    passed: boolean;
    flaggedContent?: string[];
    blockedContent?: string[];
    modifications?: ContentModification[];
}

export interface ContentModification {
    type: 'redact' | 'replace' | 'truncate';
    original: string;
    modified: string;
    reason: string;
}

export interface Decision {
    id: string;
    query: Query;
    response: Response;
    timestamp: Date;
    userId?: string;
    tenantId?: string;
    sessionId?: string;
    governanceResult: GovernanceResult;
}

export interface GovernanceResult {
    allowed: boolean;
    reason?: string;
    costInfo?: CostInfo;
    rateLimitInfo?: RateLimitInfo;
    contentValidation?: ContentValidationResult;
    appliedPolicies: string[];
    metadata?: Record<string, unknown>;
}

export interface RateLimitInfo {
    currentUsage: number;
    limit: number;
    resetTime: Date;
    window: 'minute' | 'hour' | 'day';
}

export interface AuditLog {
    id: string;
    decision: Decision;
    validationResult: ValidationResult;
    timestamp: Date;
    governanceResult: GovernanceResult;
}

export interface ManifestContext {
    permissions: string[];
    features: string[];
    config: Record<string, unknown>;
    userContext?: UserContext;
    tenantContext?: TenantContext;
}

export interface UserContext {
    userId: string;
    roles: string[];
    permissions: string[];
    preferences: UserPreferences;
    usageStats: UserUsageStats;
}

export interface UserPreferences {
    defaultModel: string;
    maxResponseLength: number;
    contentFiltering: boolean;
    costAlerts: boolean;
}

export interface UserUsageStats {
    totalRequests: number;
    totalCost: number;
    averageResponseTime: number;
    lastRequestTime: Date;
}

export interface TenantContext {
    tenantId: string;
    plan: string;
    limits: TenantLimits;
    features: string[];
    settings: TenantSettings;
}

export interface TenantLimits {
    maxRequestsPerDay: number;
    maxCostPerDay: number;
    maxUsers: number;
    maxModels: number;
}

export interface TenantSettings {
    defaultModel: string;
    contentFiltering: boolean;
    costTracking: boolean;
    auditLogging: boolean;
}

// AI Model Management
export interface AIModel {
    id: string;
    name: string;
    provider: string;
    version: string;
    capabilities: ModelCapabilities;
    pricing: ModelPricing;
    status: 'active' | 'inactive' | 'deprecated';
    metadata?: Record<string, unknown>;
}

export interface ModelCapabilities {
    maxTokens: number;
    supportsStreaming: boolean;
    supportsFunctionCalling: boolean;
    supportsVision: boolean;
    supportedLanguages: string[];
}

export interface ModelPricing {
    inputCostPer1kTokens: number;
    outputCostPer1kTokens: number;
    currency: string;
    billingUnit: 'tokens' | 'requests' | 'characters';
}

// Cost Tracking
export interface CostTracker {
    userId: string;
    tenantId?: string;
    period: 'hour' | 'day' | 'month';
    startTime: Date;
    endTime: Date;
    totalCost: number;
    requestCount: number;
    modelBreakdown: Record<string, number>;
}

// Rate Limiting
export interface RateLimiter {
    key: string;
    limit: number;
    window: number;
    currentUsage: number;
    resetTime: Date;
    blocked: boolean;
}

// Content Filtering
export interface ContentFilter {
    id: string;
    name: string;
    type: 'keyword' | 'regex' | 'ml' | 'custom';
    rules: FilterRule[];
    enabled: boolean;
    priority: number;
}

export interface FilterRule {
    pattern: string;
    action: 'block' | 'flag' | 'replace';
    replacement?: string;
    caseSensitive: boolean;
}

// Analytics and Reporting
export interface GovernanceAnalytics {
    totalRequests: number;
    totalCost: number;
    averageResponseTime: number;
    errorRate: number;
    costByModel: Record<string, number>;
    requestsByUser: Record<string, number>;
    requestsByTenant: Record<string, number>;
    contentViolations: number;
    rateLimitViolations: number;
    costLimitViolations: number;
}

export interface GovernanceReport {
    period: string;
    analytics: GovernanceAnalytics;
    topUsers: UserUsageStats[];
    topModels: ModelUsageStats[];
    violations: ViolationReport[];
    recommendations: Recommendation[];
}

export interface ModelUsageStats {
    model: string;
    requestCount: number;
    totalCost: number;
    averageResponseTime: number;
    errorRate: number;
}

export interface ViolationReport {
    type: 'content' | 'rate_limit' | 'cost_limit';
    count: number;
    users: string[];
    details: string[];
}

export interface Recommendation {
    type: 'cost_optimization' | 'security' | 'performance';
    title: string;
    description: string;
    impact: 'low' | 'medium' | 'high';
    action: string;
}
