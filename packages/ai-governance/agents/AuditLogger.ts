import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';

export class AuditLogger {
  private supabase: SupabaseClient<Database>;

  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async log(eventType: string, eventData: any): Promise<void> {
    try {
      const { error } = await this.supabase.from('audit_logs').insert({
        event_type: eventType,
        event_data: eventData,
        user_id: eventData.user_id || null,
        tenant_id: eventData.tenant_id || null,
        consciousness_impact: eventData.consciousness_impact || 0,
        created_at: new Date().toISOString(),
      });

      if (error) {
        console.error('Failed to log audit event:', error);
        throw new Error(`Audit logging failed: ${error.message}`);
      }
    } catch (error) {
      console.error('Audit logging error:', error);
      // Don't throw here to avoid breaking the main flow
      // In production, you might want to send this to a fallback logging service
    }
  }

  async logAgentActivity(agentType: string, activity: string, details: any): Promise<void> {
    await this.log('agent_activity', {
      agent_type: agentType,
      activity: activity,
      details: details,
      timestamp: new Date().toISOString(),
    });
  }

  async logSchemaChange(tableName: string, changeType: string, details: any): Promise<void> {
    await this.log('schema_change', {
      table_name: tableName,
      change_type: changeType,
      details: details,
      timestamp: new Date().toISOString(),
    });
  }

  async logPerformanceEvent(metricType: string, value: number, benchmark: number): Promise<void> {
    await this.log('performance_event', {
      metric_type: metricType,
      value: value,
      benchmark: benchmark,
      performance_score: this.calculatePerformanceScore(value, benchmark),
      timestamp: new Date().toISOString(),
    });
  }

  async logSecurityEvent(eventType: string, severity: string, details: any): Promise<void> {
    await this.log('security_event', {
      event_type: eventType,
      severity: severity,
      details: details,
      timestamp: new Date().toISOString(),
    });
  }

  async logComplianceEvent(
    complianceType: string,
    status: string,
    violations: any[]
  ): Promise<void> {
    await this.log('compliance_event', {
      compliance_type: complianceType,
      status: status,
      violations: violations,
      timestamp: new Date().toISOString(),
    });
  }

  async logConsciousnessEvent(
    level: number,
    emotionalState: string,
    learningProgress: number
  ): Promise<void> {
    await this.log('consciousness_event', {
      level: level,
      emotional_state: emotionalState,
      learning_progress: learningProgress,
      consciousness_impact: this.calculateConsciousnessImpact(level, learningProgress),
      timestamp: new Date().toISOString(),
    });
  }

  async logResourceAllocation(
    tenantId: string,
    resourceType: string,
    allocated: number,
    used: number
  ): Promise<void> {
    await this.log('resource_allocation', {
      tenant_id: tenantId,
      resource_type: resourceType,
      allocated_amount: allocated,
      used_amount: used,
      efficiency_score: this.calculateEfficiencyScore(allocated, used),
      timestamp: new Date().toISOString(),
    });
  }

  async logScalingEvent(
    tenantId: string,
    scalingType: string,
    actions: any[],
    performanceImprovement: number
  ): Promise<void> {
    await this.log('scaling_event', {
      tenant_id: tenantId,
      scaling_type: scalingType,
      actions: actions,
      performance_improvement: performanceImprovement,
      timestamp: new Date().toISOString(),
    });
  }

  async logHealingEvent(
    tenantId: string,
    issueType: string,
    actions: any[],
    systemStability: number
  ): Promise<void> {
    await this.log('healing_event', {
      tenant_id: tenantId,
      issue_type: issueType,
      actions: actions,
      system_stability: systemStability,
      timestamp: new Date().toISOString(),
    });
  }

  async logLearningEvent(
    tenantId: string,
    patternType: string,
    confidence: number,
    learningProgress: number
  ): Promise<void> {
    await this.log('learning_event', {
      tenant_id: tenantId,
      pattern_type: patternType,
      confidence_score: confidence,
      learning_progress: learningProgress,
      timestamp: new Date().toISOString(),
    });
  }

  async logHealthEvent(tenantId: string, overallHealth: string, metrics: any): Promise<void> {
    await this.log('health_event', {
      tenant_id: tenantId,
      overall_health: overallHealth,
      metrics: metrics,
      timestamp: new Date().toISOString(),
    });
  }

  async logError(error: Error, context: any): Promise<void> {
    await this.log('error', {
      error_message: error.message,
      error_stack: error.stack,
      context: context,
      timestamp: new Date().toISOString(),
    });
  }

  async getAuditTrail(
    tenantId?: string,
    eventType?: string,
    startDate?: string,
    endDate?: string
  ): Promise<any[]> {
    try {
      let query = this.supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (tenantId) {
        query = query.eq('tenant_id', tenantId);
      }

      if (eventType) {
        query = query.eq('event_type', eventType);
      }

      if (startDate) {
        query = query.gte('created_at', startDate);
      }

      if (endDate) {
        query = query.lte('created_at', endDate);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get audit trail: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Failed to get audit trail:', error);
      return [];
    }
  }

  async getAuditSummary(tenantId?: string, days: number = 30): Promise<any> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await this.supabase
        .from('audit_logs')
        .select('event_type, consciousness_impact, created_at')
        .eq('tenant_id', tenantId || '')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to get audit summary: ${error.message}`);
      }

      const summary = {
        total_events: data?.length || 0,
        event_types: this.groupByEventType(data || []),
        consciousness_impact: this.calculateTotalConsciousnessImpact(data || []),
        average_consciousness_impact: this.calculateAverageConsciousnessImpact(data || []),
        period_days: days,
      };

      return summary;
    } catch (error) {
      console.error('Failed to get audit summary:', error);
      return {
        total_events: 0,
        event_types: {},
        consciousness_impact: 0,
        average_consciousness_impact: 0,
        period_days: days,
      };
    }
  }

  async exportAuditTrail(tenantId?: string, format: 'json' | 'csv' = 'json'): Promise<string> {
    try {
      const auditTrail = await this.getAuditTrail(tenantId);

      if (format === 'csv') {
        return this.convertToCSV(auditTrail);
      }

      return JSON.stringify(auditTrail, null, 2);
    } catch (error) {
      console.error('Failed to export audit trail:', error);
      return '';
    }
  }

  private calculatePerformanceScore(value: number, benchmark: number): number {
    if (benchmark === 0) return 0;
    const ratio = value / benchmark;
    return Math.min(100, Math.max(0, (1 - ratio) * 100));
  }

  private calculateConsciousnessImpact(level: number, learningProgress: number): number {
    return level * 0.6 + learningProgress * 0.4;
  }

  private calculateEfficiencyScore(allocated: number, used: number): number {
    if (allocated === 0) return 0;
    return Math.min(100, Math.max(0, (used / allocated) * 100));
  }

  private groupByEventType(data: any[]): Record<string, number> {
    return data.reduce((acc, item) => {
      acc[item.event_type] = (acc[item.event_type] || 0) + 1;
      return acc;
    }, {});
  }

  private calculateTotalConsciousnessImpact(data: any[]): number {
    return data.reduce((total, item) => total + (item.consciousness_impact || 0), 0);
  }

  private calculateAverageConsciousnessImpact(data: any[]): number {
    if (data.length === 0) return 0;
    const total = this.calculateTotalConsciousnessImpact(data);
    return total / data.length;
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map((header) => {
        const value = row[header];
        if (typeof value === 'object') {
          return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
        }
        return `"${String(value || '').replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }
}
