import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';
import {
  AIAgent,
  DatabaseManifest,
  SchemaChange,
  SchemaHealthMetrics,
  SchemaPattern,
  DataSample,
} from '../types/governance.types';
import { AuditLogger } from './AuditLogger';
import { LearningMemory } from './LearningMemory';
import { SchemaBenchmark } from './SchemaBenchmark';
import { DataSampler } from './DataSampler';
import { SQLGenerator } from './SQLGenerator';

export class SchemaGuardian implements AIAgent {
  private supabase: SupabaseClient<Database>;
  private auditLogger: AuditLogger;
  private manifest: DatabaseManifest;
  private confidenceScore: number = 0.85;

  // Enhanced 2.0 Components
  private learningMemory: LearningMemory;
  private schemaBenchmark: SchemaBenchmark;
  private dataSampler: DataSampler;
  private currentHealthMetrics: SchemaHealthMetrics | null = null;

  constructor(supabase: SupabaseClient<Database>, auditLogger: AuditLogger) {
    this.supabase = supabase;
    this.auditLogger = auditLogger;

    // Initialize enhanced components
    this.learningMemory = new LearningMemory(supabase, auditLogger);
    this.schemaBenchmark = new SchemaBenchmark(supabase, auditLogger);
    this.dataSampler = new DataSampler(supabase, auditLogger);
  }

  async initialize(manifest: DatabaseManifest): Promise<void> {
    this.manifest = manifest;

    // Initialize all enhanced components
    await Promise.all([
      this.learningMemory.initialize(manifest),
      this.schemaBenchmark.initialize(manifest),
      this.dataSampler.initialize(manifest),
    ]);

    await this.auditLogger.log('schema_guardian_2_initialized', {
      agent_type: this.getAgentType(),
      manifest_version: manifest.version,
      enhanced_components: ['learning_memory', 'schema_benchmark', 'data_sampler'],
      timestamp: new Date().toISOString(),
    });
  }

  async runShadowMode(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];

    try {
      // 🧬 Learning Loop: Get pattern insights
      const patterns = await this.learningMemory.runShadowMode();
      await this.logPatternInsights(patterns);

      // 📊 Schema Benchmark: Get current health metrics
      this.currentHealthMetrics = await this.schemaBenchmark.runShadowMode();
      await this.logHealthMetrics(this.currentHealthMetrics);

      // 📁 Real Data Sampling: Analyze actual data
      const dataSamples = await this.dataSampler.runShadowMode();
      await this.logDataSamples(dataSamples);

      // 🔍 Enhanced 3NF Analysis with real data insights
      const violations = await this.analyze3NFViolationsWithData(dataSamples);

      // 🎯 Generate enhanced recommendations with learning insights
      for (const violation of violations) {
        const recommendation = await this.generateEnhancedSchemaRecommendation(violation, patterns);
        if (recommendation) {
          recommendations.push(recommendation);
        }
      }

      // 🛡️ Compliance with learning-based confidence adjustments
      const complianceFields = await this.checkComplianceFieldsWithLearning();
      for (const field of complianceFields) {
        recommendations.push(field);
      }

      // ⚡ Performance optimizations with benchmark insights
      const performanceOptimizations = await this.checkPerformanceOptimizationsWithBenchmark();
      for (const optimization of performanceOptimizations) {
        recommendations.push(optimization);
      }

      // 📈 Log comprehensive analysis results
      await this.auditLogger.log('schema_guardian_2_shadow_mode', {
        agent_type: this.getAgentType(),
        recommendations_count: recommendations.length,
        violations_found: violations.length,
        patterns_identified: patterns.length,
        data_samples_analyzed: dataSamples.length,
        health_score: this.currentHealthMetrics?.overallHealth,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await this.auditLogger.log('schema_guardian_2_error', {
        agent_type: this.getAgentType(),
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return recommendations;
  }

  async handleDatabaseChange(payload: any): Promise<void> {
    // Enhanced monitoring with learning integration
    if (
      payload.eventType === 'INSERT' ||
      payload.eventType === 'UPDATE' ||
      payload.eventType === 'DELETE'
    ) {
      await this.analyzeSchemaImpactWithLearning(payload);
    }

    // Notify all enhanced components
    await Promise.all([
      this.learningMemory.handleDatabaseChange(payload),
      this.schemaBenchmark.handleDatabaseChange(payload),
      this.dataSampler.handleDatabaseChange(payload),
    ]);
  }

  getAgentType(): string {
    return 'schema_guardian_2';
  }

  getConfidenceScore(): number {
    return this.confidenceScore;
  }

  // 🧠 Enhanced Learning Methods
  async recordFeedback(feedback: {
    violationType: string;
    recommendationAccepted: boolean;
    table: string;
    column?: string;
    confidence: number;
    developerFeedback?: string;
    implementationResult?: 'success' | 'failure' | 'partial';
  }): Promise<void> {
    await this.learningMemory.recordFeedback(feedback);

    // Adjust global confidence based on feedback
    const adjustment = await this.learningMemory.getConfidenceAdjustment(
      feedback.violationType,
      feedback.table
    );
    this.confidenceScore = Math.max(0.7, Math.min(0.95, this.confidenceScore + adjustment));
  }

  async getPatternInsights(violationType: string, table: string): Promise<SchemaPattern | null> {
    return await this.learningMemory.getPatternInsights(violationType, table);
  }

  // 📊 Enhanced Benchmark Methods
  async getCurrentHealthMetrics(): Promise<SchemaHealthMetrics | null> {
    return this.currentHealthMetrics;
  }

  async getBenchmarkHistory(days: number = 30): Promise<any[]> {
    return await this.schemaBenchmark.getBenchmarkHistory(days);
  }

  async getTrendAnalysis(): Promise<any> {
    return await this.schemaBenchmark.getTrendAnalysis();
  }

  // 📁 Enhanced Data Analysis Methods
  async sampleTableData(tableName: string): Promise<DataSample[]> {
    return await this.dataSampler.sampleTableData(tableName);
  }

  async detectNonAtomicValues(tableName: string, columnName: string): Promise<number> {
    return await this.dataSampler.detectNonAtomicValues(tableName, columnName);
  }

  // Private Enhanced Methods
  private async analyze3NFViolationsWithData(dataSamples: DataSample[]): Promise<any[]> {
    const violations: any[] = [];

    try {
      // Get all tables in the database
      const { data: tables, error } = await this.supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public');

      if (error) {
        throw new Error(`Failed to get tables: ${error.message}`);
      }

      // Analyze each table with real data insights
      for (const table of tables || []) {
        const tableViolations = await this.analyzeTable3NFWithData(table.table_name, dataSamples);
        violations.push(...tableViolations);
      }
    } catch (error) {
      await this.auditLogger.log('3nf_analysis_with_data_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return violations;
  }

  private async analyzeTable3NFWithData(
    tableName: string,
    dataSamples: DataSample[]
  ): Promise<any[]> {
    const violations: any[] = [];

    try {
      // Get table columns and their data types
      const { data: columns, error } = await this.supabase
        .from('information_schema.columns')
        .select('column_name, data_type, is_nullable, column_default')
        .eq('table_schema', 'public')
        .eq('table_name', tableName);

      if (error) {
        throw new Error(`Failed to get columns for table ${tableName}: ${error.message}`);
      }

      // Enhanced 1NF analysis with real data
      const atomicViolations = await this.check1NFViolationsWithData(
        tableName,
        columns || [],
        dataSamples
      );
      violations.push(...atomicViolations);

      // Enhanced 2NF analysis
      const partialDependencyViolations = await this.check2NFViolations(tableName, columns || []);
      violations.push(...partialDependencyViolations);

      // Enhanced 3NF analysis
      const transitiveViolations = await this.check3NFViolations(tableName, columns || []);
      violations.push(...transitiveViolations);
    } catch (error) {
      await this.auditLogger.log('table_3nf_analysis_with_data_error', {
        table_name: tableName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return violations;
  }

  private async check1NFViolationsWithData(
    tableName: string,
    columns: any[],
    dataSamples: DataSample[]
  ): Promise<any[]> {
    const violations: any[] = [];

    // Find relevant data samples for this table
    const tableSamples = dataSamples.filter((sample) => sample.tableName === tableName);

    for (const column of columns) {
      const columnSample = tableSamples.find((sample) => sample.columnName === column.column_name);

      if (columnSample) {
        // Use real data analysis
        if (columnSample.nonAtomicValues > 0) {
          violations.push({
            table_name: tableName,
            column_name: column.column_name,
            violation_type: '1NF',
            description: `Non-atomic values detected in column ${column.column_name} (${columnSample.nonAtomicValues} instances)`,
            severity: columnSample.nonAtomicValues > 10 ? 'high' : 'medium',
            data_evidence: columnSample.sampleData.slice(0, 5), // Show first 5 examples
          });
        }
      } else {
        // Fallback to metadata analysis
        if (column.data_type === 'character varying' || column.data_type === 'text') {
          violations.push({
            table_name: tableName,
            column_name: column.column_name,
            violation_type: '1NF',
            description: `Potential non-atomic values in column ${column.column_name}`,
            severity: 'medium',
          });
        }
      }
    }

    return violations;
  }

  private async check2NFViolations(tableName: string, columns: any[]): Promise<any[]> {
    const violations: any[] = [];

    try {
      // Get primary key information
      const { data: primaryKeys, error } = await this.supabase
        .from('information_schema.key_column_usage')
        .select('column_name')
        .eq('table_schema', 'public')
        .eq('table_name', tableName)
        .eq('constraint_name', `${tableName}_pkey`);

      if (error) {
        throw new Error(`Failed to get primary keys for table ${tableName}: ${error.message}`);
      }

      const pkColumns = (primaryKeys || []).map((pk: any) => pk.column_name);

      // Check for partial dependencies with learning insights
      for (const column of columns) {
        if (!pkColumns.includes(column.column_name)) {
          // Get pattern insights for this type of violation
          const pattern = await this.getPatternInsights('2NF', tableName);

          violations.push({
            table_name: tableName,
            column_name: column.column_name,
            violation_type: '2NF',
            description: `Potential partial dependency in column ${column.column_name}`,
            severity: 'high',
            pattern_insight: pattern?.recommendedAction || null,
          });
        }
      }
    } catch (error) {
      await this.auditLogger.log('2nf_analysis_error', {
        table_name: tableName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return violations;
  }

  private async check3NFViolations(tableName: string, columns: any[]): Promise<any[]> {
    const violations: any[] = [];

    try {
      // Check for transitive dependencies with learning insights
      for (const column of columns) {
        if (column.column_name.includes('_name') || column.column_name.includes('_description')) {
          const pattern = await this.getPatternInsights('3NF', tableName);

          violations.push({
            table_name: tableName,
            column_name: column.column_name,
            violation_type: '3NF',
            description: `Potential transitive dependency in column ${column.column_name}`,
            severity: 'medium',
            pattern_insight: pattern?.recommendedAction || null,
          });
        }
      }
    } catch (error) {
      await this.auditLogger.log('3nf_analysis_error', {
        table_name: tableName,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return violations;
  }

  private async generateEnhancedSchemaRecommendation(
    violation: any,
    patterns: SchemaPattern[]
  ): Promise<SchemaChange | null> {
    // Get confidence adjustment from learning memory
    const confidenceAdjustment = await this.learningMemory.getConfidenceAdjustment(
      violation.violation_type,
      violation.table_name
    );

    const adjustedConfidence = Math.max(
      0.7,
      Math.min(0.95, this.confidenceScore + confidenceAdjustment)
    );

    const recommendation: SchemaChange = {
      type: 'alter_table',
      table_name: violation.table_name,
      column_name: violation.column_name,
      description: `Fix ${violation.violation_type} violation: ${violation.description}`,
      confidence: adjustedConfidence,
      impact_level: violation.severity === 'high' ? 'high' : 'medium',
      consciousness_impact: 0.1,
    };

    // Add specific recommendations based on violation type and patterns
    switch (violation.violation_type) {
      case '1NF':
        recommendation.data_type = 'jsonb';
        recommendation.constraints = ["CHECK (jsonb_typeof(column_name) = 'string')"];
        if (violation.data_evidence) {
          recommendation.description += ` - Found ${violation.data_evidence.length} examples of non-atomic data`;
        }
        break;
      case '2NF':
        recommendation.description += ' - Consider normalizing to separate table';
        if (violation.pattern_insight) {
          recommendation.description += ` - ${violation.pattern_insight}`;
        }
        break;
      case '3NF':
        recommendation.description += ' - Consider extracting to lookup table';
        if (violation.pattern_insight) {
          recommendation.description += ` - ${violation.pattern_insight}`;
        }
        break;
    }

    // 🎯 Generate SQL statement and tests
    recommendation.sqlStatement = SQLGenerator.generateSQL(recommendation);
    recommendation.tests = SQLGenerator.generateTests(recommendation);
    recommendation.rollbackPlan = SQLGenerator.generateRollbackPlan(recommendation);

    // 📊 Calculate benchmark impact
    if (this.currentHealthMetrics) {
      recommendation.benchmarkImpact = {
        normalizationScoreChange: violation.violation_type === '1NF' ? 5 : 3,
        complianceScoreChange: 0,
        optimizationScoreChange: violation.violation_type === '3NF' ? 2 : 0,
      };
    }

    return recommendation;
  }

  private async checkComplianceFieldsWithLearning(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];

    try {
      // Check for HIPAA compliance fields with learning insights
      if (this.manifest.compliance.hipaa) {
        const hipaaFields = await this.checkHIPAAFields();
        for (const field of hipaaFields) {
          const pattern = await this.getPatternInsights('compliance', field.table_name);
          if (pattern) {
            field.description += ` - ${pattern.recommendedAction}`;
          }
          recommendations.push(field);
        }
      }

      // Check for PCI DSS compliance fields
      if (this.manifest.compliance.pci_dss) {
        const pciFields = await this.checkPCIDSSFields();
        recommendations.push(...pciFields);
      }

      // Check for GDPR compliance fields
      if (this.manifest.compliance.gdpr) {
        const gdprFields = await this.checkGDPRFields();
        recommendations.push(...gdprFields);
      }

      // Check for SOX compliance fields
      if (this.manifest.compliance.sox) {
        const soxFields = await this.checkSOXFields();
        recommendations.push(...soxFields);
      }

      // Check for ISO27001 compliance fields
      if (this.manifest.compliance.iso27001) {
        const isoFields = await this.checkISO27001Fields();
        recommendations.push(...isoFields);
      }
    } catch (error) {
      await this.auditLogger.log('compliance_fields_check_with_learning_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return recommendations;
  }

  private async checkPerformanceOptimizationsWithBenchmark(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];

    try {
      // Use benchmark insights to prioritize optimizations
      const currentMetrics = await this.getCurrentHealthMetrics();

      if (currentMetrics && currentMetrics.performanceHealth < 80) {
        // Performance needs improvement
        const missingIndexes = await this.identifyMissingIndexes();
        for (const index of missingIndexes) {
          const recommendation: SchemaChange = {
            type: 'add_column', // This would be handled by IndexOptimizer
            table_name: index.table_name,
            column_name: index.column_name,
            data_type: 'index',
            description: `Add index for performance optimization on ${index.table_name}.${index.column_name} - Current performance score: ${currentMetrics.performanceHealth}`,
            confidence: this.confidenceScore,
            impact_level: 'medium',
            consciousness_impact: 0.1,
          };

          // Generate SQL and tests
          recommendation.sqlStatement = SQLGenerator.generateSQL(recommendation);
          recommendation.tests = SQLGenerator.generateTests(recommendation);
          recommendation.rollbackPlan = SQLGenerator.generateRollbackPlan(recommendation);

          recommendations.push(recommendation);
        }
      }

      // Check for table partitioning opportunities
      const partitioningOpportunities = await this.identifyPartitioningOpportunities();
      for (const partition of partitioningOpportunities) {
        const recommendation: SchemaChange = {
          type: 'alter_table',
          table_name: partition.table_name,
          description: `Consider partitioning table ${partition.table_name} by ${partition.partition_column} - Performance optimization`,
          confidence: this.confidenceScore,
          impact_level: 'medium',
          consciousness_impact: 0.1,
        };

        recommendations.push(recommendation);
      }
    } catch (error) {
      await this.auditLogger.log('performance_optimization_with_benchmark_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return recommendations;
  }

  // Legacy methods for backward compatibility
  private async checkHIPAAFields(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];
    const requiredFields = ['audit_trail', 'encryption_status', 'access_log', 'data_retention'];

    for (const field of requiredFields) {
      const exists = await this.checkFieldExists('users', field);
      if (!exists) {
        recommendations.push({
          type: 'add_column',
          table_name: 'users',
          column_name: field,
          data_type: field === 'audit_trail' ? 'jsonb' : 'boolean',
          description: `Add HIPAA compliance field: ${field}`,
          confidence: this.confidenceScore,
          impact_level: 'high',
          consciousness_impact: 0.2,
        });
      }
    }

    return recommendations;
  }

  private async checkPCIDSSFields(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];
    const requiredFields = ['card_encryption', 'pci_audit_log', 'tokenization_status'];

    for (const field of requiredFields) {
      const exists = await this.checkFieldExists('payments', field);
      if (!exists) {
        recommendations.push({
          type: 'add_column',
          table_name: 'payments',
          column_name: field,
          data_type: 'boolean',
          description: `Add PCI DSS compliance field: ${field}`,
          confidence: this.confidenceScore,
          impact_level: 'high',
          consciousness_impact: 0.2,
        });
      }
    }

    return recommendations;
  }

  private async checkGDPRFields(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];
    const requiredFields = [
      'consent_status',
      'data_portability',
      'right_to_forget',
      'privacy_preferences',
    ];

    for (const field of requiredFields) {
      const exists = await this.checkFieldExists('users', field);
      if (!exists) {
        recommendations.push({
          type: 'add_column',
          table_name: 'users',
          column_name: field,
          data_type: field === 'privacy_preferences' ? 'jsonb' : 'boolean',
          description: `Add GDPR compliance field: ${field}`,
          confidence: this.confidenceScore,
          impact_level: 'high',
          consciousness_impact: 0.2,
        });
      }
    }

    return recommendations;
  }

  private async checkSOXFields(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];
    const requiredFields = ['financial_integrity', 'change_management', 'sox_audit_trail'];

    for (const field of requiredFields) {
      const exists = await this.checkFieldExists('transactions', field);
      if (!exists) {
        recommendations.push({
          type: 'add_column',
          table_name: 'transactions',
          column_name: field,
          data_type: field === 'sox_audit_trail' ? 'jsonb' : 'boolean',
          description: `Add SOX compliance field: ${field}`,
          confidence: this.confidenceScore,
          impact_level: 'high',
          consciousness_impact: 0.2,
        });
      }
    }

    return recommendations;
  }

  private async checkISO27001Fields(): Promise<SchemaChange[]> {
    const recommendations: SchemaChange[] = [];
    const requiredFields = ['information_security', 'risk_assessment', 'incident_management'];

    for (const field of requiredFields) {
      const exists = await this.checkFieldExists('security_events', field);
      if (!exists) {
        recommendations.push({
          type: 'add_column',
          table_name: 'security_events',
          column_name: field,
          data_type: 'jsonb',
          description: `Add ISO27001 compliance field: ${field}`,
          confidence: this.confidenceScore,
          impact_level: 'high',
          consciousness_impact: 0.2,
        });
      }
    }

    return recommendations;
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

      if (error) {
        return false;
      }

      return !!data;
    } catch (error) {
      return false;
    }
  }

  private async identifyMissingIndexes(): Promise<any[]> {
    // This is a simplified implementation
    // In a real system, you'd analyze query patterns and identify missing indexes
    return [
      { table_name: 'users', column_name: 'email' },
      { table_name: 'transactions', column_name: 'created_at' },
      { table_name: 'audit_logs', column_name: 'event_type' },
    ];
  }

  private async identifyPartitioningOpportunities(): Promise<any[]> {
    // This is a simplified implementation
    // In a real system, you'd analyze table sizes and access patterns
    return [
      { table_name: 'audit_logs', partition_column: 'created_at' },
      { table_name: 'performance_metrics', partition_column: 'created_at' },
    ];
  }

  private async analyzeSchemaImpactWithLearning(payload: any): Promise<void> {
    // Analyze the impact of database changes on schema integrity with learning insights
    const pattern = await this.getPatternInsights('schema_impact', payload.table);

    await this.auditLogger.log('schema_impact_analysis_with_learning', {
      table_name: payload.table,
      event_type: payload.eventType,
      impact_assessment: 'low',
      pattern_insight: pattern?.recommendedAction || null,
      timestamp: new Date().toISOString(),
    });
  }

  // Logging methods for enhanced insights
  private async logPatternInsights(patterns: SchemaPattern[]): Promise<void> {
    for (const pattern of patterns) {
      await this.auditLogger.log('pattern_insight', {
        pattern_type: pattern.patternType,
        pattern_name: pattern.patternName,
        frequency: pattern.frequency,
        confidence: pattern.confidence,
        recommended_action: pattern.recommendedAction,
        timestamp: new Date().toISOString(),
      });
    }
  }

  private async logHealthMetrics(metrics: SchemaHealthMetrics): Promise<void> {
    await this.auditLogger.log('schema_health_metrics', {
      overall_health: metrics.overallHealth,
      normalization_health: metrics.normalizationHealth,
      compliance_health: metrics.complianceHealth,
      performance_health: metrics.performanceHealth,
      security_health: metrics.securityHealth,
      trends: metrics.trends,
      timestamp: new Date().toISOString(),
    });
  }

  private async logDataSamples(samples: DataSample[]): Promise<void> {
    for (const sample of samples.slice(0, 10)) {
      // Log first 10 samples
      await this.auditLogger.log('data_sample_analysis', {
        table_name: sample.tableName,
        column_name: sample.columnName,
        data_type: sample.dataType,
        non_atomic_values: sample.nonAtomicValues,
        transitive_dependencies: sample.transitiveDependencies,
        distribution_skew: sample.distributionSkew,
        timestamp: new Date().toISOString(),
      });
    }
  }
}
