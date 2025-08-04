import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from './database.types';

// Core AI Agent Interface
export interface AIAgent {
  initialize(manifest: DatabaseManifest): Promise<void>;
  runShadowMode(): Promise<any[]>;
  handleDatabaseChange(payload: any): Promise<void>;
  getAgentType(): string;
  getConfidenceScore(): number;
}

// Database Manifest Interface
export interface DatabaseManifest {
  version: string;
  name: string;
  description: string;
  ai_governance: {
    enabled: boolean;
    shadow_mode: boolean;
    consciousness_enabled: boolean;
    agents: {
      [key: string]: {
        enabled: boolean;
        auto_execute: boolean;
        confidence_threshold: number;
        consciousness_impact: number;
      };
    };
    soft_delete: {
      enabled: boolean;
      audit_trail: boolean;
      retention_days: number;
      consciousness_tracking: boolean;
    };
  };
  compliance: {
    hipaa: boolean;
    pci_dss: boolean;
    sox: boolean;
    gdpr: boolean;
    iso27001: boolean;
  };
  performance: {
    optimization_enabled: boolean;
    benchmark_thresholds: {
      query_time_ms: number;
      index_efficiency: number;
      cache_hit_ratio: number;
    };
  };
  security: {
    encryption_enabled: boolean;
    audit_logging: boolean;
    access_control: boolean;
  };
}

// AI Recommendations Interface
export interface AIRecommendations {
  schema_changes: SchemaChange[];
  index_optimizations: IndexOptimization[];
  compliance_actions: ComplianceAction[];
  security_measures: SecurityMeasure[];
  performance_improvements: PerformanceImprovement[];
  backup_strategies: BackupStrategy[];
  consciousness_insights: ConsciousnessInsight[];
}

// Enhanced SchemaGuardian 2.0 Types
export interface LearningMemory {
  violationType: string;
  recommendationAccepted: boolean;
  table: string;
  column?: string;
  confidence: number;
  timestamp: string;
  developerFeedback?: string;
  implementationResult?: 'success' | 'failure' | 'partial';
}

export interface SchemaBenchmark {
  normalizationScore: number; // % of tables with 1NF, 2NF, 3NF
  complianceScore: number; // % of required compliance fields present
  optimizationScore: number; // # of tables with optimal indexing, partitioning
  timestamp: string;
  trend: 'improving' | 'declining' | 'stable';
}

export interface DataSample {
  tableName: string;
  columnName: string;
  sampleData: any[];
  dataType: string;
  nonAtomicValues: number;
  transitiveDependencies: number;
  distributionSkew: number;
}

export interface SQLStatement {
  type: 'ALTER_TABLE' | 'CREATE_INDEX' | 'CREATE_TABLE' | 'DROP_COLUMN' | 'ADD_CONSTRAINT';
  statement: string;
  rollbackStatement: string;
  estimatedExecutionTime: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface SchemaTest {
  testName: string;
  testQuery: string;
  expectedResult: any;
  description: string;
  critical: boolean;
}

// Enhanced SchemaChange with SQL generation and testing
export interface SchemaChange {
  type:
    | 'create_table'
    | 'alter_table'
    | 'drop_table'
    | 'add_column'
    | 'modify_column'
    | 'drop_column';
  table_name: string;
  column_name?: string;
  data_type?: string;
  constraints?: string[];
  description: string;
  confidence: number;
  impact_level: 'low' | 'medium' | 'high';
  consciousness_impact: number;
  // New fields for SchemaGuardian 2.0
  sqlStatement?: SQLStatement;
  tests?: SchemaTest[];
  learningMemory?: LearningMemory;
  benchmarkImpact?: {
    normalizationScoreChange: number;
    complianceScoreChange: number;
    optimizationScoreChange: number;
  };
  dataSample?: DataSample;
  rollbackPlan?: {
    sqlStatement: string;
    riskAssessment: string;
    estimatedDowntime: number;
  };
}

// Schema Health Metrics
export interface SchemaHealthMetrics {
  overallHealth: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
  normalizationHealth: number; // 0-100
  complianceHealth: number; // 0-100
  performanceHealth: number; // 0-100
  securityHealth: number; // 0-100
  lastUpdated: string;
  trends: {
    normalization: 'improving' | 'declining' | 'stable';
    compliance: 'improving' | 'declining' | 'stable';
    performance: 'improving' | 'declining' | 'stable';
    security: 'improving' | 'declining' | 'stable';
  };
}

// Pattern Recognition for Learning
export interface SchemaPattern {
  patternType: 'violation' | 'optimization' | 'compliance' | 'security';
  patternName: string;
  frequency: number;
  confidence: number;
  description: string;
  recommendedAction: string;
  examples: string[];
}

// Index Optimization Interface
export interface IndexOptimization {
  type: 'create_index' | 'drop_index' | 'modify_index';
  table_name: string;
  index_name: string;
  columns: string[];
  index_type: 'btree' | 'hash' | 'gin' | 'gist';
  description: string;
  confidence: number;
  performance_impact: number;
  consciousness_impact: number;
}

// Compliance Action Interface
export interface ComplianceAction {
  type:
    | 'hipaa_compliance'
    | 'pci_dss_compliance'
    | 'sox_compliance'
    | 'gdpr_compliance'
    | 'iso27001_compliance';
  action: string;
  description: string;
  confidence: number;
  compliance_level: 'low' | 'medium' | 'high';
  consciousness_impact: number;
  required_fields?: string[];
  validation_rules?: string[];
}

// Security Measure Interface
export interface SecurityMeasure {
  type:
    | 'encryption'
    | 'access_control'
    | 'audit_logging'
    | 'threat_detection'
    | 'vulnerability_scan';
  measure: string;
  description: string;
  confidence: number;
  security_level: 'low' | 'medium' | 'high';
  consciousness_impact: number;
  implementation_details?: string;
}

// Performance Improvement Interface
export interface PerformanceImprovement {
  type: 'query_optimization' | 'connection_pooling' | 'caching' | 'partitioning' | 'compression';
  improvement: string;
  description: string;
  confidence: number;
  performance_gain: number;
  consciousness_impact: number;
  implementation_details?: string;
}

// Backup Strategy Interface
export interface BackupStrategy {
  type: 'full_backup' | 'incremental_backup' | 'point_in_time_recovery' | 'cross_region_backup';
  strategy: string;
  description: string;
  confidence: number;
  retention_period: number;
  consciousness_impact: number;
  schedule?: string;
}

// Consciousness Insight Interface
export interface ConsciousnessInsight {
  type:
    | 'consciousness_level'
    | 'emotional_state'
    | 'learning_progress'
    | 'ethical_decision'
    | 'trust_score';
  value: any;
  description: string;
  timestamp: string;
}

// Consciousness State Interface
export interface ConsciousnessState {
  level: number;
  emotionalState: string;
  learningProgress: number;
  trustScore: number;
  ethicalDecisions: number;
  lastUpdated: string;
}

// Resource Requirements Interface
export interface ResourceRequirements {
  storage_gb: number;
  memory_mb: number;
  cpu_cores: number;
  network_bandwidth_mbps: number;
  database_connections: number;
  compliance_level: 'low' | 'medium' | 'high';
}

// Tenant Configuration Interface
export interface TenantConfig {
  tenantId: string;
  databaseUrl: string;
  isolationLevel: 'schema' | 'database' | 'instance';
  resourceQuotas: {
    storage_gb: number;
    memory_mb: number;
    cpu_cores: number;
    network_bandwidth_mbps: number;
    database_connections: number;
  };
  backupSchedule: string;
  monitoringUrl: string;
}

// Installation Result Interface
export interface InstallationResult {
  tenantId: string;
  databaseUrl: string;
  schemaVersion: string;
  complianceStatus: string;
  performanceMetrics: {
    query_time_ms: number;
    index_efficiency: number;
    cache_hit_ratio: number;
  };
  monitoringUrl: string;
  learningEnabled: boolean;
}

// Allocation Result Interface
export interface AllocationResult {
  tenantId: string;
  allocatedResources: {
    storage_gb: number;
    memory_mb: number;
    cpu_cores: number;
    network_bandwidth_mbps: number;
    database_connections: number;
  };
  allocationEfficiency: number;
  costEstimate: number;
}

// Performance Analysis Interface
export interface PerformanceAnalysis {
  queryPerformance: {
    average_query_time_ms: number;
    slow_queries_count: number;
    query_throughput: number;
  };
  indexUsage: {
    index_hit_ratio: number;
    unused_indexes: number;
    missing_indexes: number;
  };
  connectionUtilization: {
    active_connections: number;
    max_connections: number;
    connection_wait_time_ms: number;
  };
  cachePerformance: {
    cache_hit_ratio: number;
    cache_size_mb: number;
    cache_eviction_rate: number;
  };
  ioPerformance: {
    read_throughput_mbps: number;
    write_throughput_mbps: number;
    io_wait_percentage: number;
  };
}

// Optimization Opportunity Interface
export interface OptimizationOpportunity {
  type:
    | 'query_optimization'
    | 'index_creation'
    | 'index_removal'
    | 'connection_optimization'
    | 'cache_optimization'
    | 'io_optimization';
  description: string;
  potential_improvement: number;
  implementation_cost: 'low' | 'medium' | 'high';
  confidence: number;
}

// Optimization Interface
export interface Optimization {
  type: string;
  description: string;
  implementation: string;
  expected_improvement: number;
  risk_level: 'low' | 'medium' | 'high';
}

// Optimization Result Interface
export interface OptimizationResult {
  optimizationsApplied: Optimization[];
  performanceImprovement: number;
  riskAssessment: string;
  rollbackPlan: string;
}

// Compliance Requirements Interface
export interface ComplianceRequirements {
  hipaa: {
    required: boolean;
    data_encryption: boolean;
    access_controls: boolean;
    audit_logging: boolean;
    data_retention: boolean;
  };
  pci_dss: {
    required: boolean;
    card_data_encryption: boolean;
    access_controls: boolean;
    audit_logging: boolean;
    vulnerability_scanning: boolean;
  };
  sox: {
    required: boolean;
    financial_data_integrity: boolean;
    access_controls: boolean;
    audit_logging: boolean;
    change_management: boolean;
  };
  gdpr: {
    required: boolean;
    data_protection: boolean;
    consent_management: boolean;
    data_portability: boolean;
    breach_notification: boolean;
  };
  iso27001: {
    required: boolean;
    information_security: boolean;
    risk_management: boolean;
    access_controls: boolean;
    incident_management: boolean;
  };
}

// Compliance Status Interface
export interface ComplianceStatus {
  status: 'compliant' | 'non_compliant' | 'partially_compliant';
  violations: string[];
  recommendations: string[];
  audit_trail: string[];
}

// Compliance Measures Interface
export interface ComplianceMeasures {
  applied: string[];
  pending: string[];
  failed: string[];
  audit_trail: string[];
}

// Compliance Monitoring Interface
export interface ComplianceMonitoring {
  status: 'compliant' | 'non_compliant' | 'partially_compliant';
  violations: string[];
  alerts: string[];
  last_check: string;
}

// Compliance Reports Interface
export interface ComplianceReports {
  hipaa_report: string;
  pci_dss_report: string;
  sox_report: string;
  gdpr_report: string;
  iso27001_report: string;
  summary_report: string;
}

// Resource Usage Interface
export interface ResourceUsage {
  cpu_percentage: number;
  memory_percentage: number;
  storage_percentage: number;
  network_bandwidth_percentage: number;
  database_connections_percentage: number;
}

// Predicted Needs Interface
export interface PredictedNeeds {
  cpu_cores: number;
  memory_mb: number;
  storage_gb: number;
  network_bandwidth_mbps: number;
  database_connections: number;
  confidence: number;
}

// Optimized Allocation Interface
export interface OptimizedAllocation {
  cpu_cores: number;
  memory_mb: number;
  storage_gb: number;
  network_bandwidth_mbps: number;
  database_connections: number;
  cost_efficiency: number;
}

// Scaling Needs Interface
export interface ScalingNeeds {
  scale_up: boolean;
  scale_down: boolean;
  cpu_adjustment: number;
  memory_adjustment: number;
  storage_adjustment: number;
  network_adjustment: number;
  confidence: number;
}

// Scaling Actions Interface
export interface ScalingActions {
  actions: string[];
  estimated_cost: number;
  estimated_improvement: number;
  risk_level: 'low' | 'medium' | 'high';
}

// Scaling Result Interface
export interface ScalingResult {
  actionsExecuted: string[];
  performanceImprovement: number;
  costImpact: number;
  riskAssessment: string;
}

// Health Status Interface
export interface HealthStatus {
  overall_health: 'healthy' | 'warning' | 'critical';
  database_health: number;
  connection_health: number;
  performance_health: number;
  resource_health: number;
  error_rate: number;
}

// Health Issue Interface
export interface HealthIssue {
  type: 'performance' | 'connection' | 'resource' | 'error' | 'security';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  impact: string;
  recommended_action: string;
}

// Healing Action Interface
export interface HealingAction {
  type: string;
  description: string;
  implementation: string;
  expected_outcome: string;
  risk_level: 'low' | 'medium' | 'high';
}

// Healing Result Interface
export interface HealingResult {
  actionsExecuted: HealingAction[];
  systemStability: number;
  performanceImprovement: number;
  errorReduction: number;
}

// Learning Data Interface
export interface LearningData {
  queryPatterns: any[];
  performanceMetrics: any[];
  userBehavior: any[];
  resourceUsage: any[];
  errorPatterns: any[];
}

// Learning Patterns Interface
export interface LearningPatterns {
  queryPatterns: any[];
  performancePatterns: any[];
  userBehaviorPatterns: any[];
  resourcePatterns: any[];
  errorPatterns: any[];
}

// Learning Action Interface
export interface LearningAction {
  type: string;
  description: string;
  implementation: string;
  expected_improvement: number;
  confidence: number;
}

// Learning Result Interface
export interface LearningResult {
  actionsApplied: LearningAction[];
  learningEffectiveness: number;
  patternRecognition: number;
  optimizationAccuracy: number;
}
