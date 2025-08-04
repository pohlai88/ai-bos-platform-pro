// Core AI Governance Engine
export { AIGovernanceEngine } from './core/AIGovernanceEngine';

// AI Agents
export { SchemaGuardian } from './agents/SchemaGuardian';
export { AuditLogger } from './agents/AuditLogger';
export { ConsciousnessMonitor } from './agents/ConsciousnessMonitor';

// Types
export type {
  AIAgent,
  DatabaseManifest,
  AIRecommendations,
  SchemaChange,
  IndexOptimization,
  ComplianceAction,
  SecurityMeasure,
  PerformanceImprovement,
  BackupStrategy,
  ConsciousnessInsight,
  ConsciousnessState,
  ResourceRequirements,
  TenantConfig,
  InstallationResult,
  AllocationResult,
  PerformanceAnalysis,
  OptimizationOpportunity,
  Optimization,
  OptimizationResult,
  ComplianceRequirements,
  ComplianceStatus,
  ComplianceMeasures,
  ComplianceMonitoring,
  ComplianceReports,
  ResourceUsage,
  PredictedNeeds,
  OptimizedAllocation,
  ScalingNeeds,
  ScalingActions,
  ScalingResult,
  HealthStatus,
  HealthIssue,
  HealingAction,
  HealingResult,
  LearningData,
  LearningPatterns,
  LearningAction,
  LearningResult,
} from './types/governance.types';

export type { Database } from './types/database.types';

// Default export for easy importing
export default {
  AIGovernanceEngine,
  SchemaGuardian,
  AuditLogger,
  ConsciousnessMonitor,
};
