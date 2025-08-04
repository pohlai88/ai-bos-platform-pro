import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';
import {
  AIAgent,
  DatabaseManifest,
  LearningMemory,
  SchemaPattern,
} from '../types/governance.types';
import { AuditLogger } from './AuditLogger';

export class LearningMemory implements AIAgent {
  private supabase: SupabaseClient<Database>;
  private auditLogger: AuditLogger;
  private manifest: DatabaseManifest;
  private confidenceScore: number = 0.9;
  private learningData: Map<string, LearningMemory[]> = new Map();
  private patternCache: Map<string, SchemaPattern> = new Map();

  constructor(supabase: SupabaseClient<Database>, auditLogger: AuditLogger) {
    this.supabase = supabase;
    this.auditLogger = auditLogger;
  }

  async initialize(manifest: DatabaseManifest): Promise<void> {
    this.manifest = manifest;
    await this.loadHistoricalLearningData();
    await this.auditLogger.log('learning_memory_initialized', {
      agent_type: this.getAgentType(),
      manifest_version: manifest.version,
      learning_data_count: this.learningData.size,
      timestamp: new Date().toISOString(),
    });
  }

  async runShadowMode(): Promise<SchemaPattern[]> {
    const patterns: SchemaPattern[] = [];

    try {
      // Analyze learning data for patterns
      const violationPatterns = await this.analyzeViolationPatterns();
      patterns.push(...violationPatterns);

      const optimizationPatterns = await this.analyzeOptimizationPatterns();
      patterns.push(...optimizationPatterns);

      const compliancePatterns = await this.analyzeCompliancePatterns();
      patterns.push(...compliancePatterns);

      // Update pattern cache
      for (const pattern of patterns) {
        this.patternCache.set(pattern.patternName, pattern);
      }

      await this.auditLogger.log('learning_memory_shadow_mode', {
        agent_type: this.getAgentType(),
        patterns_identified: patterns.length,
        cache_size: this.patternCache.size,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await this.auditLogger.log('learning_memory_error', {
        agent_type: this.getAgentType(),
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }

    return patterns;
  }

  async handleDatabaseChange(payload: any): Promise<void> {
    // Monitor database changes for learning opportunities
    if (
      payload.eventType === 'SCHEMA_CHANGE' ||
      payload.eventType === 'RECOMMENDATION_IMPLEMENTED'
    ) {
      await this.learnFromChange(payload);
    }
  }

  getAgentType(): string {
    return 'learning_memory';
  }

  getConfidenceScore(): number {
    return this.confidenceScore;
  }

  // Core Learning Methods
  async recordFeedback(feedback: Omit<LearningMemory, 'timestamp'>): Promise<void> {
    const learningEntry: LearningMemory = {
      ...feedback,
      timestamp: new Date().toISOString(),
    };

    const key = `${feedback.violationType}_${feedback.table}`;
    if (!this.learningData.has(key)) {
      this.learningData.set(key, []);
    }
    this.learningData.get(key)!.push(learningEntry);

    // Adjust confidence based on feedback
    await this.adjustConfidence(feedback);

    await this.auditLogger.log('learning_memory_feedback_recorded', {
      violation_type: feedback.violationType,
      table: feedback.table,
      accepted: feedback.recommendationAccepted,
      confidence: feedback.confidence,
      timestamp: new Date().toISOString(),
    });
  }

  async getPatternInsights(violationType: string, table: string): Promise<SchemaPattern | null> {
    const key = `${violationType}_${table}`;
    return this.patternCache.get(key) || null;
  }

  async getConfidenceAdjustment(violationType: string, table: string): Promise<number> {
    const key = `${violationType}_${table}`;
    const history = this.learningData.get(key) || [];

    if (history.length === 0) {
      return 0; // No adjustment for new patterns
    }

    // Calculate confidence adjustment based on historical success rate
    const successRate = history.filter((h) => h.recommendationAccepted).length / history.length;
    const recentSuccessRate =
      history
        .slice(-5) // Last 5 recommendations
        .filter((h) => h.recommendationAccepted).length / Math.min(5, history.length);

    // Weight recent performance more heavily
    const weightedSuccessRate = recentSuccessRate * 0.7 + successRate * 0.3;

    // Adjust confidence by ±0.2 based on success rate
    return (weightedSuccessRate - 0.5) * 0.4;
  }

  // Private Methods
  private async loadHistoricalLearningData(): Promise<void> {
    try {
      // Load from database or cache
      const { data, error } = await this.supabase
        .from('ai_learning_memory')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(1000);

      if (error) {
        throw new Error(`Failed to load learning data: ${error.message}`);
      }

      // Group by violation type and table
      for (const entry of data || []) {
        const key = `${entry.violation_type}_${entry.table}`;
        if (!this.learningData.has(key)) {
          this.learningData.set(key, []);
        }
        this.learningData.get(key)!.push(entry as LearningMemory);
      }
    } catch (error) {
      await this.auditLogger.log('learning_data_load_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }
  }

  private async adjustConfidence(feedback: Omit<LearningMemory, 'timestamp'>): Promise<void> {
    const key = `${feedback.violationType}_${feedback.table}`;
    const history = this.learningData.get(key) || [];

    if (history.length < 3) {
      return; // Need more data for meaningful adjustment
    }

    const successRate = history.filter((h) => h.recommendationAccepted).length / history.length;

    // Adjust global confidence based on overall performance
    if (successRate > 0.8) {
      this.confidenceScore = Math.min(0.95, this.confidenceScore + 0.01);
    } else if (successRate < 0.5) {
      this.confidenceScore = Math.max(0.7, this.confidenceScore - 0.02);
    }
  }

  private async analyzeViolationPatterns(): Promise<SchemaPattern[]> {
    const patterns: SchemaPattern[] = [];
    const violationTypes = new Set<string>();

    // Collect all violation types
    for (const [key, history] of this.learningData.entries()) {
      const [violationType] = key.split('_');
      violationTypes.add(violationType);
    }

    // Analyze each violation type
    for (const violationType of violationTypes) {
      const typeHistory = Array.from(this.learningData.entries())
        .filter(([key]) => key.startsWith(violationType))
        .flatMap(([, history]) => history);

      if (typeHistory.length < 5) continue; // Need sufficient data

      const successRate =
        typeHistory.filter((h) => h.recommendationAccepted).length / typeHistory.length;
      const frequency = typeHistory.length;
      const commonTables = this.getMostFrequentTables(typeHistory);

      patterns.push({
        patternType: 'violation',
        patternName: `${violationType}_violation_pattern`,
        frequency,
        confidence: successRate,
        description: `Most common ${violationType} issue: ${commonTables.join(', ')}`,
        recommendedAction: this.generateViolationRecommendation(violationType, successRate),
        examples: commonTables.slice(0, 3),
      });
    }

    return patterns;
  }

  private async analyzeOptimizationPatterns(): Promise<SchemaPattern[]> {
    const patterns: SchemaPattern[] = [];

    // Analyze performance optimization patterns
    const optimizationHistory = Array.from(this.learningData.entries())
      .filter(([key]) => key.includes('performance') || key.includes('index'))
      .flatMap(([, history]) => history);

    if (optimizationHistory.length >= 3) {
      const successRate =
        optimizationHistory.filter((h) => h.recommendationAccepted).length /
        optimizationHistory.length;

      patterns.push({
        patternType: 'optimization',
        patternName: 'performance_optimization_pattern',
        frequency: optimizationHistory.length,
        confidence: successRate,
        description: 'Performance optimization recommendations',
        recommendedAction:
          successRate > 0.7
            ? 'Continue with current optimization strategy'
            : 'Review optimization approach',
        examples: ['index_creation', 'query_optimization', 'partitioning'],
      });
    }

    return patterns;
  }

  private async analyzeCompliancePatterns(): Promise<SchemaPattern[]> {
    const patterns: SchemaPattern[] = [];

    // Analyze compliance patterns
    const complianceHistory = Array.from(this.learningData.entries())
      .filter(
        ([key]) => key.includes('compliance') || key.includes('hipaa') || key.includes('gdpr')
      )
      .flatMap(([, history]) => history);

    if (complianceHistory.length >= 3) {
      const successRate =
        complianceHistory.filter((h) => h.recommendationAccepted).length / complianceHistory.length;

      patterns.push({
        patternType: 'compliance',
        patternName: 'compliance_pattern',
        frequency: complianceHistory.length,
        confidence: successRate,
        description: 'Compliance field recommendations',
        recommendedAction:
          successRate > 0.8 ? 'High compliance acceptance rate' : 'Review compliance requirements',
        examples: ['hipaa_fields', 'gdpr_fields', 'pci_fields'],
      });
    }

    return patterns;
  }

  private getMostFrequentTables(history: LearningMemory[]): string[] {
    const tableCounts = new Map<string, number>();

    for (const entry of history) {
      tableCounts.set(entry.table, (tableCounts.get(entry.table) || 0) + 1);
    }

    return Array.from(tableCounts.entries())
      .sort(([, a], [, b]) => b - a)
      .map(([table]) => table);
  }

  private generateViolationRecommendation(violationType: string, successRate: number): string {
    switch (violationType) {
      case '1NF':
        return successRate > 0.7
          ? 'Continue atomic value enforcement'
          : 'Review data normalization strategy';
      case '2NF':
        return successRate > 0.7
          ? 'Continue partial dependency resolution'
          : 'Reassess table structure design';
      case '3NF':
        return successRate > 0.7
          ? 'Continue transitive dependency elimination'
          : 'Review functional dependencies';
      default:
        return successRate > 0.7 ? 'Continue current approach' : 'Review and adjust strategy';
    }
  }

  private async learnFromChange(payload: any): Promise<void> {
    // Extract learning insights from database changes
    const learningInsight = {
      violationType: payload.changeType || 'unknown',
      table: payload.table || 'unknown',
      recommendationAccepted: payload.success || false,
      confidence: payload.confidence || 0.5,
      implementationResult: payload.result || 'unknown',
    };

    await this.recordFeedback(learningInsight);
  }
}
