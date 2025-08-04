export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      ai_agents: {
        Row: {
          id: string;
          name: string;
          type: string;
          status: string;
          confidence_score: number;
          last_active: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          type: string;
          status?: string;
          confidence_score?: number;
          last_active?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          type?: string;
          status?: string;
          confidence_score?: number;
          last_active?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      ai_recommendations: {
        Row: {
          id: string;
          recommendations: Json;
          consciousness_level: number;
          created_at: string;
          executed_at: string | null;
          status: string;
        };
        Insert: {
          id?: string;
          recommendations: Json;
          consciousness_level: number;
          created_at?: string;
          executed_at?: string | null;
          status?: string;
        };
        Update: {
          id?: string;
          recommendations?: Json;
          consciousness_level?: number;
          created_at?: string;
          executed_at?: string | null;
          status?: string;
        };
      };
      ai_changes: {
        Row: {
          id: string;
          change_id: string;
          type: string;
          description: string;
          details: Json;
          consciousness_impact: number;
          created_at: string;
          executed_at: string | null;
          status: string;
          rollback_data: Json | null;
        };
        Insert: {
          id?: string;
          change_id: string;
          type: string;
          description: string;
          details: Json;
          consciousness_impact: number;
          created_at?: string;
          executed_at?: string | null;
          status?: string;
          rollback_data?: Json | null;
        };
        Update: {
          id?: string;
          change_id?: string;
          type?: string;
          description?: string;
          details?: Json;
          consciousness_impact?: number;
          created_at?: string;
          executed_at?: string | null;
          status?: string;
          rollback_data?: Json | null;
        };
      };
      consciousness_monitor: {
        Row: {
          id: string;
          level: number;
          emotional_state: string;
          learning_progress: number;
          trust_score: number;
          ethical_decisions: number;
          last_updated: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          level: number;
          emotional_state: string;
          learning_progress: number;
          trust_score: number;
          ethical_decisions: number;
          last_updated?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          level?: number;
          emotional_state?: string;
          learning_progress?: number;
          trust_score?: number;
          ethical_decisions?: number;
          last_updated?: string;
          created_at?: string;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          event_type: string;
          event_data: Json;
          user_id: string | null;
          tenant_id: string | null;
          consciousness_impact: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_type: string;
          event_data: Json;
          user_id?: string | null;
          tenant_id?: string | null;
          consciousness_impact?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_type?: string;
          event_data?: Json;
          user_id?: string | null;
          tenant_id?: string | null;
          consciousness_impact?: number;
          created_at?: string;
        };
      };
      performance_metrics: {
        Row: {
          id: string;
          tenant_id: string;
          metric_type: string;
          metric_value: number;
          benchmark_value: number;
          performance_score: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          metric_type: string;
          metric_value: number;
          benchmark_value: number;
          performance_score?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          metric_type?: string;
          metric_value?: number;
          benchmark_value?: number;
          performance_score?: number;
          created_at?: string;
        };
      };
      compliance_status: {
        Row: {
          id: string;
          tenant_id: string;
          compliance_type: string;
          status: string;
          violations: Json;
          recommendations: Json;
          last_check: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          compliance_type: string;
          status: string;
          violations: Json;
          recommendations: Json;
          last_check?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          compliance_type?: string;
          status?: string;
          violations?: Json;
          recommendations?: Json;
          last_check?: string;
          created_at?: string;
        };
      };
      security_events: {
        Row: {
          id: string;
          tenant_id: string;
          event_type: string;
          severity: string;
          description: string;
          details: Json;
          resolved: boolean;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          event_type: string;
          severity: string;
          description: string;
          details: Json;
          resolved?: boolean;
          created_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          event_type?: string;
          severity?: string;
          description?: string;
          details?: Json;
          resolved?: boolean;
          created_at?: string;
          resolved_at?: string | null;
        };
      };
      tenants: {
        Row: {
          id: string;
          name: string;
          database_url: string;
          isolation_level: string;
          resource_quotas: Json;
          backup_schedule: string;
          monitoring_url: string;
          consciousness_level: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          database_url: string;
          isolation_level?: string;
          resource_quotas: Json;
          backup_schedule: string;
          monitoring_url: string;
          consciousness_level?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          database_url?: string;
          isolation_level?: string;
          resource_quotas?: Json;
          backup_schedule?: string;
          monitoring_url?: string;
          consciousness_level?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      resource_allocations: {
        Row: {
          id: string;
          tenant_id: string;
          resource_type: string;
          allocated_amount: number;
          used_amount: number;
          efficiency_score: number;
          cost_estimate: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          resource_type: string;
          allocated_amount: number;
          used_amount: number;
          efficiency_score?: number;
          cost_estimate?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          resource_type?: string;
          allocated_amount?: number;
          used_amount?: number;
          efficiency_score?: number;
          cost_estimate?: number;
          created_at?: string;
        };
      };
      learning_patterns: {
        Row: {
          id: string;
          tenant_id: string;
          pattern_type: string;
          pattern_data: Json;
          confidence_score: number;
          learning_progress: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          pattern_type: string;
          pattern_data: Json;
          confidence_score: number;
          learning_progress?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          pattern_type?: string;
          pattern_data?: Json;
          confidence_score?: number;
          learning_progress?: number;
          created_at?: string;
        };
      };
      health_monitoring: {
        Row: {
          id: string;
          tenant_id: string;
          overall_health: string;
          database_health: number;
          connection_health: number;
          performance_health: number;
          resource_health: number;
          error_rate: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          overall_health: string;
          database_health: number;
          connection_health: number;
          performance_health: number;
          resource_health: number;
          error_rate: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          overall_health?: string;
          database_health?: number;
          connection_health?: number;
          performance_health?: number;
          resource_health?: number;
          error_rate?: number;
          created_at?: string;
        };
      };
      scaling_events: {
        Row: {
          id: string;
          tenant_id: string;
          scaling_type: string;
          actions: Json;
          performance_improvement: number;
          cost_impact: number;
          risk_assessment: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          scaling_type: string;
          actions: Json;
          performance_improvement: number;
          cost_impact: number;
          risk_assessment: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          scaling_type?: string;
          actions?: Json;
          performance_improvement?: number;
          cost_impact?: number;
          risk_assessment?: string;
          created_at?: string;
        };
      };
      healing_actions: {
        Row: {
          id: string;
          tenant_id: string;
          issue_type: string;
          actions_executed: Json;
          system_stability: number;
          performance_improvement: number;
          error_reduction: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          issue_type: string;
          actions_executed: Json;
          system_stability: number;
          performance_improvement: number;
          error_reduction: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          issue_type?: string;
          actions_executed?: Json;
          system_stability?: number;
          performance_improvement?: number;
          error_reduction?: number;
          created_at?: string;
        };
      };
      database_manifests: {
        Row: {
          id: string;
          version: string;
          name: string;
          description: string;
          manifest_data: Json;
          ai_governance_config: Json;
          compliance_config: Json;
          performance_config: Json;
          security_config: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          version: string;
          name: string;
          description: string;
          manifest_data: Json;
          ai_governance_config: Json;
          compliance_config: Json;
          performance_config: Json;
          security_config: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          version?: string;
          name?: string;
          description?: string;
          manifest_data?: Json;
          ai_governance_config?: Json;
          compliance_config?: Json;
          performance_config?: Json;
          security_config?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
