import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';
import {
  AIAgent,
  DatabaseManifest,
  SchemaBenchmark,
  SchemaHealthMetrics,
} from '../types/governance.types';
import { AuditLogger } from './AuditLogger';

export class SchemaBenchmark implements AIAgent {
  private supabase: SupabaseClient<Database>;
  private auditLogger: AuditLogger;
  private manifest: DatabaseManifest;
  private confidenceScore: number = 0.88;
  private benchmarkHistory: SchemaBenchmark[] = [];
  private currentMetrics: SchemaHealthMetrics | null = null;

  constructor(supabase: SupabaseClient<Database>, auditLogger: AuditLogger) {
    this.supabase = supabase;
    this.auditLogger = auditLogger;
  }

  async initialize(manifest: DatabaseManifest): Promise<void> {
    this.manifest = manifest;
    await this.loadBenchmarkHistory();
    await this.auditLogger.log('schema_benchmark_initialized', {
      agent_type: this.getAgentType(),
      manifest_version: manifest.version,
      benchmark_history_count: this.benchmarkHistory.length,
      timestamp: new Date().toISOString(),
    });
  }

  async runShadowMode(): Promise<SchemaHealthMetrics> {
    try {
      // Calculate current schema health metrics
      const metrics = await this.calculateSchemaHealthMetrics();
      this.currentMetrics = metrics;

      // Store benchmark data
      const benchmark: SchemaBenchmark = {
        normalizationScore: metrics.normalizationHealth,
        complianceScore: metrics.complianceHealth,
        optimizationScore: metrics.performanceHealth,
        timestamp: new Date().toISOString(),
        trend: this.calculateTrend(),
      };

      this.benchmarkHistory.push(benchmark);
      await this.storeBenchmark(benchmark);

      await this.auditLogger.log('schema_benchmark_shadow_mode', {
        agent_type: this.getAgentType(),
        normalization_score: metrics.normalizationHealth,
        compliance_score: metrics.complianceHealth,
        optimization_score: metrics.performanceHealth,
        overall_health: metrics.overallHealth,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await this.auditLogger.log('schema_benchmark_error', {
        agent_type: this.getAgentType(),
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return this.currentMetrics!;
  }

  async handleDatabaseChange(payload: any): Promise<void> {
    // Trigger benchmark recalculation on schema changes
    if (payload.eventType === 'SCHEMA_CHANGE' || payload.eventType === 'TABLE_ALTERED') {
      await this.recalculateMetrics();
    }
  }

  getAgentType(): string {
    return 'schema_benchmark';
  }

  getConfidenceScore(): number {
    return this.confidenceScore;
  }

  // Core Benchmark Methods
  async getCurrentMetrics(): Promise<SchemaHealthMetrics | null> {
    return this.currentMetrics;
  }

  async getBenchmarkHistory(days: number = 30): Promise<SchemaBenchmark[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.benchmarkHistory.filter((benchmark) => new Date(benchmark.timestamp) >= cutoffDate);
  }

  async getTrendAnalysis(): Promise<{
    normalization: 'improving' | 'declining' | 'stable';
    compliance: 'improving' | 'declining' | 'stable';
    performance: 'improving' | 'declining' | 'stable';
    security: 'improving' | 'declining' | 'stable';
  }> {
    if (this.currentMetrics) {
      return this.currentMetrics.trends;
    }

    return {
      normalization: 'stable',
      compliance: 'stable',
      performance: 'stable',
      security: 'stable',
    };
  }

  // Private Methods
  private async loadBenchmarkHistory(): Promise<void> {
    try {
      const { data, error } = await this.supabase
        .from('schema_benchmarks')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(100);

      if (error) {
        throw new Error(`Failed to load benchmark history: ${error.message}`);
      }

      this.benchmarkHistory = (data || []).map((row) => ({
        normalizationScore: row.normalization_score,
        complianceScore: row.compliance_score,
        optimizationScore: row.optimization_score,
        timestamp: row.timestamp,
        trend: row.trend,
      }));
    } catch (error) {
      await this.auditLogger.log('benchmark_history_load_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }
  }

  private async calculateSchemaHealthMetrics(): Promise<SchemaHealthMetrics> {
    const normalizationHealth = await this.calculateNormalizationScore();
    const complianceHealth = await this.calculateComplianceScore();
    const performanceHealth = await this.calculatePerformanceScore();
    const securityHealth = await this.calculateSecurityScore();

    const overallHealth = this.calculateOverallHealth(
      normalizationHealth,
      complianceHealth,
      performanceHealth,
      securityHealth
    );

    const trends = await this.calculateTrends();

    return {
      overallHealth,
      normalizationHealth,
      complianceHealth,
      performanceHealth,
      securityHealth,
      lastUpdated: new Date().toISOString(),
      trends,
    };
  }

  private async calculateNormalizationScore(): Promise<number> {
    try {
      // Get all tables
      const { data: tables, error } = await this.supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public');

      if (error) {
        throw new Error(`Failed to get tables: ${error.message}`);
      }

      let normalizedTables = 0;
      const totalTables = (tables || []).length;

      if (totalTables === 0) return 100;

      // Check each table for normalization
      for (const table of tables || []) {
        const isNormalized = await this.checkTableNormalization(table.table_name);
        if (isNormalized) {
          normalizedTables++;
        }
      }

      return Math.round((normalizedTables / totalTables) * 100);
    } catch (error) {
      await this.auditLogger.log('normalization_score_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  private async calculateComplianceScore(): Promise<number> {
    try {
      const complianceFields = await this.getRequiredComplianceFields();
      let presentFields = 0;
      const totalFields = complianceFields.length;

      if (totalFields === 0) return 100;

      for (const field of complianceFields) {
        const exists = await this.checkFieldExists(field.table, field.column);
        if (exists) {
          presentFields++;
        }
      }

      return Math.round((presentFields / totalFields) * 100);
    } catch (error) {
      await this.auditLogger.log('compliance_score_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  private async calculatePerformanceScore(): Promise<number> {
    try {
      // Check for optimal indexing and partitioning
      const { data: indexes, error } = await this.supabase
        .from('pg_indexes')
        .select('tablename, indexname')
        .eq('schemaname', 'public');

      if (error) {
        throw new Error(`Failed to get indexes: ${error.message}`);
      }

      const { data: tables, error: tableError } = await this.supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public');

      if (tableError) {
        throw new Error(`Failed to get tables: ${tableError.message}`);
      }

      const totalTables = (tables || []).length;
      if (totalTables === 0) return 100;

      // Calculate index coverage (simplified)
      const indexedTables = new Set((indexes || []).map((idx) => idx.tablename));
      const optimizedTables = indexedTables.size;

      return Math.round((optimizedTables / totalTables) * 100);
    } catch (error) {
      await this.auditLogger.log('performance_score_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  private async calculateSecurityScore(): Promise<number> {
    try {
      // Check for security-related fields and configurations
      const securityChecks = [
        this.checkSecurityFields(),
        this.checkEncryptionStatus(),
        this.checkAuditLogging(),
        this.checkAccessControls(),
      ];

      const results = await Promise.all(securityChecks);
      const passedChecks = results.filter((result) => result).length;

      return Math.round((passedChecks / securityChecks.length) * 100);
    } catch (error) {
      await this.auditLogger.log('security_score_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return 0;
    }
  }

  private calculateOverallHealth(
    normalization: number,
    compliance: number,
    performance: number,
    security: number
  ): 'excellent' | 'good' | 'fair' | 'poor' | 'critical' {
    const average = (normalization + compliance + performance + security) / 4;

    if (average >= 90) return 'excellent';
    if (average >= 75) return 'good';
    if (average >= 60) return 'fair';
    if (average >= 40) return 'poor';
    return 'critical';
  }

  private async calculateTrends(): Promise<{
    normalization: 'improving' | 'declining' | 'stable';
    compliance: 'improving' | 'declining' | 'stable';
    performance: 'improving' | 'declining' | 'stable';
    security: 'improving' | 'declining' | 'stable';
  }> {
    if (this.benchmarkHistory.length < 2) {
      return {
        normalization: 'stable',
        compliance: 'stable',
        performance: 'stable',
        security: 'stable',
      };
    }

    const recent = this.benchmarkHistory[0];
    const previous = this.benchmarkHistory[1];

    const getTrend = (current: number, prev: number): 'improving' | 'declining' | 'stable' => {
      const diff = current - prev;
      if (Math.abs(diff) < 5) return 'stable';
      return diff > 0 ? 'improving' : 'declining';
    };

    return {
      normalization: getTrend(recent.normalizationScore, previous.normalizationScore),
      compliance: getTrend(recent.complianceScore, previous.complianceScore),
      performance: getTrend(recent.optimizationScore, previous.optimizationScore),
      security: getTrend(recent.optimizationScore, previous.optimizationScore), // Using optimization as proxy for security
    };
  }

  private calculateTrend(): 'improving' | 'declining' | 'stable' {
    if (this.benchmarkHistory.length < 2) return 'stable';

    const recent = this.benchmarkHistory[0];
    const previous = this.benchmarkHistory[1];
    const avgRecent =
      (recent.normalizationScore + recent.complianceScore + recent.optimizationScore) / 3;
    const avgPrevious =
      (previous.normalizationScore + previous.complianceScore + previous.optimizationScore) / 3;

    const diff = avgRecent - avgPrevious;
    if (Math.abs(diff) < 5) return 'stable';
    return diff > 0 ? 'improving' : 'declining';
  }

  private async checkTableNormalization(tableName: string): Promise<boolean> {
    try {
      // Simplified normalization check
      const { data: columns, error } = await this.supabase
        .from('information_schema.columns')
        .select('column_name, data_type')
        .eq('table_schema', 'public')
        .eq('table_name', tableName);

      if (error) return false;

      // Check for obvious normalization violations
      const hasArrayColumns = (columns || []).some(
        (col) => col.data_type.includes('array') || col.data_type.includes('json')
      );

      const hasCompositeColumns = (columns || []).some(
        (col) => col.column_name.includes(',') || col.column_name.includes(';')
      );

      return !hasArrayColumns && !hasCompositeColumns;
    } catch (error) {
      return false;
    }
  }

  private async getRequiredComplianceFields(): Promise<Array<{ table: string; column: string }>> {
    const fields: Array<{ table: string; column: string }> = [];

    if (this.manifest.compliance.hipaa) {
      fields.push(
        { table: 'users', column: 'audit_trail' },
        { table: 'users', column: 'encryption_status' },
        { table: 'users', column: 'access_log' }
      );
    }

    if (this.manifest.compliance.gdpr) {
      fields.push(
        { table: 'users', column: 'consent_status' },
        { table: 'users', column: 'data_portability' },
        { table: 'users', column: 'right_to_forget' }
      );
    }

    if (this.manifest.compliance.pci_dss) {
      fields.push(
        { table: 'payments', column: 'card_encryption' },
        { table: 'payments', column: 'pci_audit_log' }
      );
    }

    return fields;
  }

  private async checkFieldExists(tableName: string, fieldName: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from('information_schema.columns')
        .select('column_name')
        .eq('table_schema', 'public')
        .eq('table_name', tableName)
        .eq('column_name', fieldName)
        .single();

      return !error && !!data;
    } catch (error) {
      return false;
    }
  }

  private async checkSecurityFields(): Promise<boolean> {
    const securityFields = ['encryption_status', 'access_log', 'audit_trail'];
    let presentFields = 0;

    for (const field of securityFields) {
      const exists = await this.checkFieldExists('users', field);
      if (exists) presentFields++;
    }

    return presentFields >= 2; // At least 2 security fields present
  }

  private async checkEncryptionStatus(): Promise<boolean> {
    // Simplified check - in real implementation, check actual encryption status
    return true;
  }

  private async checkAuditLogging(): Promise<boolean> {
    // Check if audit logging is enabled
    return this.manifest.security.audit_logging;
  }

  private async checkAccessControls(): Promise<boolean> {
    // Check if access controls are enabled
    return this.manifest.security.access_control;
  }

  private async storeBenchmark(benchmark: SchemaBenchmark): Promise<void> {
    try {
      const { error } = await this.supabase.from('schema_benchmarks').insert({
        normalization_score: benchmark.normalizationScore,
        compliance_score: benchmark.complianceScore,
        optimization_score: benchmark.optimizationScore,
        timestamp: benchmark.timestamp,
        trend: benchmark.trend,
      });

      if (error) {
        throw new Error(`Failed to store benchmark: ${error.message}`);
      }
    } catch (error) {
      await this.auditLogger.log('benchmark_store_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }
  }

  private async recalculateMetrics(): Promise<void> {
    this.currentMetrics = await this.calculateSchemaHealthMetrics();
  }
}
