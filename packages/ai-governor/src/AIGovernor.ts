import { z } from 'zod';
import { HttpError } from '@ai-bos/shared-infrastructure';

/**
 * Query Schema
 */
export const QuerySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  tenantId: z.string().uuid().optional(),
  query: z.string().min(1),
  context: z.record(z.unknown()).optional(),
  timestamp: z.string().datetime({ offset: true }),
  metadata: z.record(z.unknown()).optional(),
});

export type Query = z.infer<typeof QuerySchema>;

/**
 * Response Schema
 */
export const ResponseSchema = z.object({
  id: z.string().uuid(),
  queryId: z.string().uuid(),
  content: z.string().min(1),
  confidence: z.number().min(0).max(1),
  sources: z.array(z.string()).optional(),
  timestamp: z.string().datetime({ offset: true }),
  metadata: z.record(z.unknown()).optional(),
});

export type Response = z.infer<typeof ResponseSchema>;

/**
 * Validation Rules Schema
 */
export const ValidationRulesSchema = z.object({
  maxResponseLength: z.number().positive().optional(),
  minConfidence: z.number().min(0).max(1).optional(),
  requiredSources: z.boolean().optional(),
  prohibitedContent: z.array(z.string()).optional(),
  allowedDomains: z.array(z.string()).optional(),
  contentFilters: z.array(z.string()).optional(),
});

export type ValidationRules = z.infer<typeof ValidationRulesSchema>;

/**
 * Validation Result Schema
 */
export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1),
  compliance: z.record(z.boolean()).default({}),
});

export type ValidationResult = z.infer<typeof ValidationResultSchema>;

/**
 * Decision Schema
 */
export const DecisionSchema = z.object({
  id: z.string().uuid(),
  queryId: z.string().uuid(),
  responseId: z.string().uuid(),
  action: z.enum(['approve', 'reject', 'flag', 'modify']),
  reason: z.string(),
  confidence: z.number().min(0).max(1),
  timestamp: z.string().datetime({ offset: true }),
  metadata: z.record(z.unknown()).optional(),
});

export type Decision = z.infer<typeof DecisionSchema>;

/**
 * Audit Log Schema
 */
export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  decisionId: z.string().uuid(),
  userId: z.string().uuid(),
  tenantId: z.string().uuid().optional(),
  action: z.string(),
  details: z.record(z.unknown()),
  timestamp: z.string().datetime({ offset: true }),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
});

export type AuditLog = z.infer<typeof AuditLogSchema>;

/**
 * Manifest Context Schema
 */
export const ManifestContextSchema = z.object({
  manifestId: z.string().uuid(),
  version: z.string(),
  permissions: z.array(z.string()).default([]),
  policies: z.record(z.unknown()).default({}),
  constraints: z.record(z.unknown()).default({}),
  features: z.array(z.string()).optional(),
  config: z.record(z.unknown()).optional(),
  userContext: z
    .object({
      userId: z.string(),
      roles: z.array(z.string()),
      permissions: z.array(z.string()),
      preferences: z.record(z.unknown()),
      usageStats: z.record(z.unknown()),
    })
    .optional(),
});

export type ManifestContext = z.infer<typeof ManifestContextSchema>;

/**
 * AI Governor Class
 * Manages AI query processing with governance and validation
 */
export class AIGovernor {
  private validationRules: ValidationRules;
  private auditEnabled: boolean;

  constructor(
    config: {
      validationRules?: ValidationRules;
      auditEnabled?: boolean;
      maxRetries?: number;
    } = {}
  ) {
    this.validationRules = {
      maxResponseLength: 10000,
      minConfidence: 0.7,
      requiredSources: false,
      prohibitedContent: [],
      allowedDomains: [],
      contentFilters: [],
      ...config.validationRules,
    };
    this.auditEnabled = config.auditEnabled ?? true;
  }

  /**
   * Process a query with AI governance
   */
  async processQuery(query: Query, context: ManifestContext): Promise<Response> {
    try {
      // Validate query
      const validatedQuery = QuerySchema.parse(query);
      const validatedContext = ManifestContextSchema.parse(context);

      // Check permissions
      await this.checkPermissions(validatedQuery, validatedContext);

      // Process query (placeholder for actual AI processing)
      const response = await this.generateResponse(validatedQuery, validatedContext);

      // Validate response
      const validationResult = await this.validateResponse(response, this.validationRules);

      if (!validationResult.valid) {
        throw HttpError.unprocessableEntity('Response validation failed', {
          errors: validationResult.errors,
          warnings: validationResult.warnings,
        });
      }

      // Audit decision
      if (this.auditEnabled) {
        await this.auditDecision({
          id: crypto.randomUUID(),
          queryId: validatedQuery.id,
          responseId: response.id,
          action: 'approve',
          reason: 'Response passed validation',
          confidence: validationResult.confidence,
          timestamp: new Date().toISOString(),
        });
      }

      return response;
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Query processing failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Validate AI response against governance rules
   */
  async validateResponse(response: Response, rules: ValidationRules): Promise<ValidationResult> {
    try {
      const validatedResponse = ResponseSchema.parse(response);
      const validatedRules = ValidationRulesSchema.parse(rules);

      const errors: string[] = [];
      const warnings: string[] = [];
      const compliance: Record<string, boolean> = {};

      // Check response length
      if (
        validatedRules.maxResponseLength &&
        validatedResponse.content.length > validatedRules.maxResponseLength
      ) {
        errors.push(
          `Response exceeds maximum length of ${validatedRules.maxResponseLength} characters`
        );
        compliance['length'] = false;
      } else {
        compliance['length'] = true;
      }

      // Check confidence level
      if (
        validatedRules.minConfidence &&
        validatedResponse.confidence < validatedRules.minConfidence
      ) {
        errors.push(
          `Response confidence ${validatedResponse.confidence} below minimum ${validatedRules.minConfidence}`
        );
        compliance['confidence'] = false;
      } else {
        compliance['confidence'] = true;
      }

      // Check required sources
      if (
        validatedRules.requiredSources &&
        (!validatedResponse.sources || validatedResponse.sources.length === 0)
      ) {
        errors.push('Response requires sources but none provided');
        compliance['sources'] = false;
      } else {
        compliance['sources'] = true;
      }

      // Check content filters
      if (validatedRules.contentFilters && validatedRules.contentFilters.length > 0) {
        const content = validatedResponse.content.toLowerCase();
        for (const filter of validatedRules.contentFilters) {
          if (content.includes(filter.toLowerCase())) {
            errors.push(`Content contains prohibited term: ${filter}`);
            compliance['content'] = false;
            break;
          }
        }
        if (compliance['content'] !== false) {
          compliance['content'] = true;
        }
      }

      const confidence = Math.min(1, Math.max(0, 1 - errors.length * 0.2));
      const valid = errors.length === 0;

      return {
        valid,
        confidence,
        errors,
        warnings,
        compliance,
      };
    } catch (error) {
      throw HttpError.internalServerError('Response validation failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Audit a governance decision
   */
  async auditDecision(decision: Decision): Promise<AuditLog> {
    try {
      const validatedDecision = DecisionSchema.parse(decision);

      const auditLog: AuditLog = {
        id: crypto.randomUUID(),
        decisionId: validatedDecision.id,
        userId: validatedDecision.queryId, // Using queryId as userId for now
        action: validatedDecision.action,
        details: {
          reason: validatedDecision.reason,
          confidence: validatedDecision.confidence,
          queryId: validatedDecision.queryId,
          responseId: validatedDecision.responseId,
        },
        timestamp: new Date().toISOString(),
      };

      // In a real implementation, this would be stored in a database
      console.log('Audit log created:', auditLog);

      return auditLog;
    } catch (error) {
      throw HttpError.internalServerError('Audit decision failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Check user permissions for query
   */
  private async checkPermissions(query: Query, _context: ManifestContext): Promise<void> {
    // Placeholder for permission checking logic
    // In a real implementation, this would check user roles, quotas, etc.
    console.log('Checking permissions for query:', query.id);
  }

  /**
   * Generate AI response (placeholder)
   */
  private async generateResponse(query: Query, _context: ManifestContext): Promise<Response> {
    // Placeholder for actual AI response generation
    return {
      id: crypto.randomUUID(),
      queryId: query.id,
      content: `Generated response for query: ${query.query}`,
      confidence: 0.85,
      timestamp: new Date().toISOString(),
      metadata: {
        model: 'gpt-4',
        tokens: 150,
      },
    };
  }

  /**
   * Get audit logs for a time period
   */
  async getAuditLogs(
    startTime: string,
    endTime: string,
    userId?: string,
    tenantId?: string
  ): Promise<AuditLog[]> {
    // Placeholder for audit log retrieval
    // In a real implementation, this would query a database
    console.log('Retrieving audit logs:', { startTime, endTime, userId, tenantId });
    return [];
  }

  /**
   * Get governance statistics
   */
  async getGovernanceStats(timeRange: { start: string; end: string }): Promise<{
    totalQueries: number;
    approvedResponses: number;
    rejectedResponses: number;
    flaggedResponses: number;
    averageConfidence: number;
    complianceRate: number;
  }> {
    // Placeholder for governance statistics
    // In a real implementation, this would aggregate data from audit logs
    console.log('Calculating governance stats for time range:', timeRange);

    return {
      totalQueries: 100,
      approvedResponses: 85,
      rejectedResponses: 10,
      flaggedResponses: 5,
      averageConfidence: 0.82,
      complianceRate: 0.85,
    };
  }

  /**
   * Update validation rules
   */
  updateValidationRules(newRules: Partial<ValidationRules>): void {
    this.validationRules = {
      ...this.validationRules,
      ...newRules,
    };
  }

  /**
   * Get current validation rules
   */
  getValidationRules(): ValidationRules {
    return { ...this.validationRules };
  }

  /**
   * Enable or disable audit logging
   */
  setAuditEnabled(enabled: boolean): void {
    this.auditEnabled = enabled;
  }

  /**
   * Check if audit logging is enabled
   */
  isAuditEnabled(): boolean {
    return this.auditEnabled;
  }
}
