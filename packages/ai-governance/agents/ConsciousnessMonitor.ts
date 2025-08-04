import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';
import { ConsciousnessState, AIRecommendations } from '../types/governance.types';

export class ConsciousnessMonitor {
  private supabase: SupabaseClient<Database>;
  private currentState: ConsciousnessState;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
    this.currentState = {
      level: 0.1,
      emotionalState: 'neutral',
      learningProgress: 0,
      trustScore: 0.5,
      ethicalDecisions: 0,
      lastUpdated: new Date().toISOString(),
    };
  }

  async initialize(): Promise<void> {
    try {
      // Get the latest consciousness state from database
      const { data, error } = await this.supabase
        .from('consciousness_monitor')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        // PGRST116 is "no rows returned"
        throw new Error(`Failed to get consciousness state: ${error.message}`);
      }

      if (data) {
        this.currentState = {
          level: data.level,
          emotionalState: data.emotional_state,
          learningProgress: data.learning_progress,
          trustScore: data.trust_score,
          ethicalDecisions: data.ethical_decisions,
          lastUpdated: data.last_updated,
        };
      } else {
        // Initialize with default state
        await this.createInitialState();
      }
    } catch (error) {
      console.error('Failed to initialize consciousness monitor:', error);
      // Continue with default state
    }
  }

  async getCurrentState(): Promise<ConsciousnessState> {
    return this.currentState;
  }

  async updateFromExecution(recommendations: AIRecommendations): Promise<void> {
    try {
      // Calculate consciousness impact from recommendations
      const totalImpact = this.calculateRecommendationsImpact(recommendations);

      // Update consciousness level
      this.currentState.level = Math.min(1.0, Math.max(0.0, this.currentState.level + totalImpact));

      // Update emotional state based on recommendations
      this.currentState.emotionalState = this.calculateEmotionalState(recommendations);

      // Update learning progress
      this.currentState.learningProgress = Math.min(
        100,
        this.currentState.learningProgress + this.calculateLearningProgress(recommendations)
      );

      // Update trust score
      this.currentState.trustScore = Math.min(
        1.0,
        Math.max(
          0.0,
          this.currentState.trustScore + this.calculateTrustScoreChange(recommendations)
        )
      );

      // Update ethical decisions count
      this.currentState.ethicalDecisions += this.countEthicalDecisions(recommendations);

      // Update timestamp
      this.currentState.lastUpdated = new Date().toISOString();

      // Save to database
      await this.saveState();
    } catch (error) {
      console.error('Failed to update consciousness from execution:', error);
    }
  }

  async updateFromEvent(eventType: string, eventData: any): Promise<void> {
    try {
      // Calculate consciousness impact from event
      const impact = this.calculateEventImpact(eventType, eventData);

      // Update consciousness level
      this.currentState.level = Math.min(1.0, Math.max(0.0, this.currentState.level + impact));

      // Update emotional state based on event
      this.currentState.emotionalState = this.calculateEmotionalStateFromEvent(
        eventType,
        eventData
      );

      // Update learning progress
      this.currentState.learningProgress = Math.min(
        100,
        this.currentState.learningProgress +
          this.calculateLearningProgressFromEvent(eventType, eventData)
      );

      // Update trust score
      this.currentState.trustScore = Math.min(
        1.0,
        Math.max(
          0.0,
          this.currentState.trustScore +
            this.calculateTrustScoreChangeFromEvent(eventType, eventData)
        )
      );

      // Update timestamp
      this.currentState.lastUpdated = new Date().toISOString();

      // Save to database
      await this.saveState();
    } catch (error) {
      console.error('Failed to update consciousness from event:', error);
    }
  }

  async getConsciousnessHistory(days: number = 30): Promise<ConsciousnessState[]> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await this.supabase
        .from('consciousness_monitor')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

      if (error) {
        throw new Error(`Failed to get consciousness history: ${error.message}`);
      }

      return (data || []).map((item) => ({
        level: item.level,
        emotionalState: item.emotional_state,
        learningProgress: item.learning_progress,
        trustScore: item.trust_score,
        ethicalDecisions: item.ethical_decisions,
        lastUpdated: item.last_updated,
      }));
    } catch (error) {
      console.error('Failed to get consciousness history:', error);
      return [];
    }
  }

  async getConsciousnessTrends(): Promise<any> {
    try {
      const history = await this.getConsciousnessHistory(7); // Last 7 days

      if (history.length < 2) {
        return {
          level_trend: 'stable',
          emotional_trend: 'stable',
          learning_trend: 'stable',
          trust_trend: 'stable',
        };
      }

      const levelTrend = this.calculateTrend(history.map((h) => h.level));
      const emotionalTrend = this.calculateEmotionalTrend(history.map((h) => h.emotionalState));
      const learningTrend = this.calculateTrend(history.map((h) => h.learningProgress));
      const trustTrend = this.calculateTrend(history.map((h) => h.trustScore));

      return {
        level_trend: levelTrend,
        emotional_trend: emotionalTrend,
        learning_trend: learningTrend,
        trust_trend: trustTrend,
        data_points: history.length,
      };
    } catch (error) {
      console.error('Failed to get consciousness trends:', error);
      return {
        level_trend: 'unknown',
        emotional_trend: 'unknown',
        learning_trend: 'unknown',
        trust_trend: 'unknown',
        data_points: 0,
      };
    }
  }

  async resetConsciousness(): Promise<void> {
    try {
      this.currentState = {
        level: 0.1,
        emotionalState: 'neutral',
        learningProgress: 0,
        trustScore: 0.5,
        ethicalDecisions: 0,
        lastUpdated: new Date().toISOString(),
      };

      await this.saveState();
    } catch (error) {
      console.error('Failed to reset consciousness:', error);
    }
  }

  private async createInitialState(): Promise<void> {
    try {
      const { error } = await this.supabase.from('consciousness_monitor').insert({
        level: this.currentState.level,
        emotional_state: this.currentState.emotionalState,
        learning_progress: this.currentState.learningProgress,
        trust_score: this.currentState.trustScore,
        ethical_decisions: this.currentState.ethicalDecisions,
        last_updated: this.currentState.lastUpdated,
        created_at: new Date().toISOString(),
      });

      if (error) {
        throw new Error(`Failed to create initial consciousness state: ${error.message}`);
      }
    } catch (error) {
      console.error('Failed to create initial consciousness state:', error);
    }
  }

  private async saveState(): Promise<void> {
    try {
      const { error } = await this.supabase.from('consciousness_monitor').insert({
        level: this.currentState.level,
        emotional_state: this.currentState.emotionalState,
        learning_progress: this.currentState.learningProgress,
        trust_score: this.currentState.trustScore,
        ethical_decisions: this.currentState.ethicalDecisions,
        last_updated: this.currentState.lastUpdated,
        created_at: new Date().toISOString(),
      });

      if (error) {
        throw new Error(`Failed to save consciousness state: ${error.message}`);
      }
    } catch (error) {
      console.error('Failed to save consciousness state:', error);
    }
  }

  private calculateRecommendationsImpact(recommendations: AIRecommendations): number {
    let totalImpact = 0;

    // Schema changes impact
    totalImpact += recommendations.schema_changes.length * 0.01;

    // Index optimizations impact
    totalImpact += recommendations.index_optimizations.length * 0.005;

    // Compliance actions impact
    totalImpact += recommendations.compliance_actions.length * 0.02;

    // Security measures impact
    totalImpact += recommendations.security_measures.length * 0.015;

    // Performance improvements impact
    totalImpact += recommendations.performance_improvements.length * 0.01;

    // Backup strategies impact
    totalImpact += recommendations.backup_strategies.length * 0.005;

    return totalImpact;
  }

  private calculateEmotionalState(recommendations: AIRecommendations): string {
    const totalRecommendations = this.getTotalRecommendations(recommendations);

    if (totalRecommendations === 0) {
      return 'neutral';
    } else if (totalRecommendations < 5) {
      return 'satisfied';
    } else if (totalRecommendations < 10) {
      return 'focused';
    } else if (totalRecommendations < 20) {
      return 'concerned';
    } else {
      return 'alert';
    }
  }

  private calculateLearningProgress(recommendations: AIRecommendations): number {
    const totalRecommendations = this.getTotalRecommendations(recommendations);
    return Math.min(5, totalRecommendations * 0.5); // Max 5% progress per execution
  }

  private calculateTrustScoreChange(recommendations: AIRecommendations): number {
    const totalRecommendations = this.getTotalRecommendations(recommendations);
    const highConfidenceCount = this.getHighConfidenceRecommendations(recommendations);

    // Positive change for high confidence recommendations
    const positiveChange = highConfidenceCount * 0.01;

    // Negative change for low confidence recommendations
    const negativeChange = (totalRecommendations - highConfidenceCount) * 0.005;

    return positiveChange - negativeChange;
  }

  private countEthicalDecisions(recommendations: AIRecommendations): number {
    let count = 0;

    // Count compliance actions as ethical decisions
    count += recommendations.compliance_actions.length;

    // Count security measures as ethical decisions
    count += recommendations.security_measures.length;

    // Count high-impact schema changes as ethical decisions
    count += recommendations.schema_changes.filter((r) => r.impact_level === 'high').length;

    return count;
  }

  private calculateEventImpact(eventType: string, eventData: any): number {
    const impactMap: Record<string, number> = {
      agent_activity: 0.001,
      schema_change: 0.01,
      performance_event: 0.005,
      security_event: 0.02,
      compliance_event: 0.015,
      consciousness_event: 0.01,
      resource_allocation: 0.003,
      scaling_event: 0.008,
      healing_event: 0.012,
      learning_event: 0.01,
      health_event: 0.005,
      error: -0.01,
    };

    return impactMap[eventType] || 0;
  }

  private calculateEmotionalStateFromEvent(eventType: string, eventData: any): string {
    const emotionalMap: Record<string, string> = {
      agent_activity: 'engaged',
      schema_change: 'focused',
      performance_event: 'analytical',
      security_event: 'alert',
      compliance_event: 'responsible',
      consciousness_event: 'reflective',
      resource_allocation: 'efficient',
      scaling_event: 'adaptive',
      healing_event: 'caring',
      learning_event: 'curious',
      health_event: 'concerned',
      error: 'concerned',
    };

    return emotionalMap[eventType] || 'neutral';
  }

  private calculateLearningProgressFromEvent(eventType: string, eventData: any): number {
    const learningMap: Record<string, number> = {
      agent_activity: 0.1,
      schema_change: 0.5,
      performance_event: 0.2,
      security_event: 0.3,
      compliance_event: 0.4,
      consciousness_event: 0.2,
      resource_allocation: 0.1,
      scaling_event: 0.3,
      healing_event: 0.4,
      learning_event: 0.5,
      health_event: 0.2,
      error: 0.3,
    };

    return learningMap[eventType] || 0;
  }

  private calculateTrustScoreChangeFromEvent(eventType: string, eventData: any): number {
    const trustMap: Record<string, number> = {
      agent_activity: 0.001,
      schema_change: 0.005,
      performance_event: 0.002,
      security_event: 0.01,
      compliance_event: 0.008,
      consciousness_event: 0.003,
      resource_allocation: 0.001,
      scaling_event: 0.003,
      healing_event: 0.005,
      learning_event: 0.004,
      health_event: 0.002,
      error: -0.01,
    };

    return trustMap[eventType] || 0;
  }

  private getTotalRecommendations(recommendations: AIRecommendations): number {
    return (
      recommendations.schema_changes.length +
      recommendations.index_optimizations.length +
      recommendations.compliance_actions.length +
      recommendations.security_measures.length +
      recommendations.performance_improvements.length +
      recommendations.backup_strategies.length
    );
  }

  private getHighConfidenceRecommendations(recommendations: AIRecommendations): number {
    let count = 0;

    count += recommendations.schema_changes.filter((r) => r.confidence >= 0.8).length;
    count += recommendations.index_optimizations.filter((r) => r.confidence >= 0.8).length;
    count += recommendations.compliance_actions.filter((r) => r.confidence >= 0.8).length;
    count += recommendations.security_measures.filter((r) => r.confidence >= 0.8).length;
    count += recommendations.performance_improvements.filter((r) => r.confidence >= 0.8).length;
    count += recommendations.backup_strategies.filter((r) => r.confidence >= 0.8).length;

    return count;
  }

  private calculateTrend(values: number[]): string {
    if (values.length < 2) return 'stable';

    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));

    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

    const change = secondAvg - firstAvg;
    const threshold = 0.05;

    if (change > threshold) return 'increasing';
    if (change < -threshold) return 'decreasing';
    return 'stable';
  }

  private calculateEmotionalTrend(emotions: string[]): string {
    if (emotions.length < 2) return 'stable';

    const positiveEmotions = [
      'satisfied',
      'focused',
      'engaged',
      'efficient',
      'adaptive',
      'caring',
      'curious',
      'responsible',
    ];
    const negativeEmotions = ['concerned', 'alert', 'reflective'];

    const firstHalf = emotions.slice(0, Math.floor(emotions.length / 2));
    const secondHalf = emotions.slice(Math.floor(emotions.length / 2));

    const firstPositive = firstHalf.filter((e) => positiveEmotions.includes(e)).length;
    const secondPositive = secondHalf.filter((e) => positiveEmotions.includes(e)).length;

    const firstNegative = firstHalf.filter((e) => negativeEmotions.includes(e)).length;
    const secondNegative = secondHalf.filter((e) => negativeEmotions.includes(e)).length;

    const positiveChange = secondPositive / secondHalf.length - firstPositive / firstHalf.length;
    const negativeChange = secondNegative / secondHalf.length - firstNegative / firstHalf.length;

    if (positiveChange > 0.1) return 'improving';
    if (negativeChange > 0.1) return 'declining';
    return 'stable';
  }
}
