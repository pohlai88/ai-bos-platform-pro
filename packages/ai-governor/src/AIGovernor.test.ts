import { describe, it, expect, beforeEach } from 'vitest';
import { AIGovernor, QuerySchema, ResponseSchema, ValidationRulesSchema } from './AIGovernor';
import { HttpError } from '@ai-bos/shared-infrastructure';

describe('AIGovernor', () => {
  let aiGovernor: AIGovernor;

  beforeEach(() => {
    aiGovernor = new AIGovernor({
      validationRules: {
        maxResponseLength: 1000,
        minConfidence: 0.7,
        requiredSources: false,
        prohibitedContent: ['sensitive', 'confidential'],
        contentFilters: ['personal', 'private'],
      },
      auditEnabled: true,
      maxRetries: 3,
    });
  });

  describe('processQuery', () => {
    it('should process a valid query successfully', async () => {
      const query = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        query: 'What is the weather today?',
        timestamp: new Date().toISOString(),
      };

      const context = {
        manifestId: '123e4567-e89b-12d3-a456-426614174002',
        version: '1.0.0',
        permissions: ['ai:query', 'ai:govern'],
      };

      const response = await aiGovernor.processQuery(query, context);

      expect(response).toBeDefined();
      expect(response.queryId).toBe(query.id);
      expect(response.content).toContain(query.query);
      expect(response.confidence).toBeGreaterThan(0);
      expect(response.confidence).toBeLessThanOrEqual(1);
    });

    it('should reject query with insufficient permissions', async () => {
      const query = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        query: 'What is the weather today?',
        timestamp: new Date().toISOString(),
      };

      const context = {
        manifestId: '123e4567-e89b-12d3-a456-426614174002',
        version: '1.0.0',
        permissions: ['read'], // Insufficient permissions
      };

      await expect(aiGovernor.processQuery(query, context)).rejects.toThrow(HttpError);
    });

    it('should validate query schema', async () => {
      const invalidQuery = {
        id: 'invalid-uuid',
        userId: 'invalid-uuid',
        query: '', // Empty query
        timestamp: 'invalid-date',
      };

      const context = {
        manifestId: '123e4567-e89b-12d3-a456-426614174002',
        version: '1.0.0',
        permissions: ['ai:query'],
      };

      await expect(aiGovernor.processQuery(invalidQuery as any, context)).rejects.toThrow();
    });
  });

  describe('validateResponse', () => {
    it('should validate response successfully', async () => {
      const response = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        content: 'The weather is sunny today.',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      };

      const rules = {
        maxResponseLength: 1000,
        minConfidence: 0.7,
        requiredSources: false,
      };

      const result = await aiGovernor.validateResponse(response, rules);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.confidence).toBe(0.85);
    });

    it('should reject response with low confidence', async () => {
      const response = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        content: 'The weather is sunny today.',
        confidence: 0.5, // Below minimum
        timestamp: new Date().toISOString(),
      };

      const rules = {
        minConfidence: 0.7,
      };

      const result = await aiGovernor.validateResponse(response, rules);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Response confidence 0.5 below minimum 0.7');
    });

    it('should reject response with prohibited content', async () => {
      const response = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        content: 'This contains sensitive information.',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      };

      const rules = {
        prohibitedContent: ['sensitive'],
      };

      const result = await aiGovernor.validateResponse(response, rules);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Response contains prohibited content');
    });

    it('should flag response with filtered content', async () => {
      const response = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        content: 'This contains personal information.',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      };

      const rules = {
        contentFilters: ['personal'],
      };

      const result = await aiGovernor.validateResponse(response, rules);

      expect(result.valid).toBe(true);
      expect(result.warnings).toContain('Response contains potentially sensitive content');
    });

    it('should reject response exceeding length limit', async () => {
      const longContent = 'A'.repeat(1500); // Exceeds 1000 character limit
      const response = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        content: longContent,
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      };

      const rules = {
        maxResponseLength: 1000,
      };

      const result = await aiGovernor.validateResponse(response, rules);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Response exceeds maximum length of 1000 characters');
    });
  });

  describe('auditDecision', () => {
    it('should create audit log successfully', async () => {
      const decision = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        responseId: '123e4567-e89b-12d3-a456-426614174002',
        action: 'approve' as const,
        reason: 'Response passed validation',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      };

      const auditLog = await aiGovernor.auditDecision(decision);

      expect(auditLog).toBeDefined();
      expect(auditLog.decisionId).toBe(decision.id);
      expect(auditLog.action).toBe('approve');
      expect(auditLog.details.reason).toBe('Response passed validation');
    });

    it('should validate decision schema', async () => {
      const invalidDecision = {
        id: 'invalid-uuid',
        queryId: 'invalid-uuid',
        responseId: 'invalid-uuid',
        action: 'invalid-action',
        reason: '',
        confidence: 1.5, // Invalid confidence
        timestamp: 'invalid-date',
      };

      await expect(aiGovernor.auditDecision(invalidDecision as any)).rejects.toThrow();
    });
  });

  describe('getAuditLogs', () => {
    it('should return audit logs', async () => {
      const startTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(); // 24 hours ago
      const endTime = new Date().toISOString();

      const logs = await aiGovernor.getAuditLogs(startTime, endTime);

      expect(Array.isArray(logs)).toBe(true);
    });
  });

  describe('getGovernanceStats', () => {
    it('should return governance statistics', async () => {
      const timeRange = {
        start: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        end: new Date().toISOString(),
      };

      const stats = await aiGovernor.getGovernanceStats(timeRange);

      expect(stats).toHaveProperty('totalQueries');
      expect(stats).toHaveProperty('approvedResponses');
      expect(stats).toHaveProperty('rejectedResponses');
      expect(stats).toHaveProperty('flaggedResponses');
      expect(stats).toHaveProperty('averageConfidence');
      expect(stats).toHaveProperty('complianceRate');
    });
  });

  describe('validation rules management', () => {
    it('should update validation rules', () => {
      const newRules = {
        maxResponseLength: 2000,
        minConfidence: 0.8,
      };

      aiGovernor.updateValidationRules(newRules);
      const currentRules = aiGovernor.getValidationRules();

      expect(currentRules.maxResponseLength).toBe(2000);
      expect(currentRules.minConfidence).toBe(0.8);
    });

    it('should get current validation rules', () => {
      const rules = aiGovernor.getValidationRules();

      expect(rules.maxResponseLength).toBe(1000);
      expect(rules.minConfidence).toBe(0.7);
      expect(rules.prohibitedContent).toContain('sensitive');
    });
  });

  describe('audit settings', () => {
    it('should enable and disable audit logging', () => {
      expect(aiGovernor.isAuditEnabled()).toBe(true);

      aiGovernor.setAuditEnabled(false);
      expect(aiGovernor.isAuditEnabled()).toBe(false);

      aiGovernor.setAuditEnabled(true);
      expect(aiGovernor.isAuditEnabled()).toBe(true);
    });
  });

  describe('schema validation', () => {
    it('should validate Query schema', () => {
      const validQuery = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        query: 'What is the weather?',
        timestamp: new Date().toISOString(),
      };

      const result = QuerySchema.safeParse(validQuery);
      expect(result.success).toBe(true);
    });

    it('should reject invalid Query schema', () => {
      const invalidQuery = {
        id: 'invalid-uuid',
        userId: 'invalid-uuid',
        query: '',
        timestamp: 'invalid-date',
      };

      const result = QuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
    });

    it('should validate Response schema', () => {
      const validResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        queryId: '123e4567-e89b-12d3-a456-426614174001',
        content: 'The weather is sunny.',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      };

      const result = ResponseSchema.safeParse(validResponse);
      expect(result.success).toBe(true);
    });

    it('should validate ValidationRules schema', () => {
      const validRules = {
        maxResponseLength: 1000,
        minConfidence: 0.7,
        requiredSources: false,
        prohibitedContent: ['sensitive'],
        allowedDomains: ['example.com'],
        contentFilters: ['personal'],
      };

      const result = ValidationRulesSchema.safeParse(validRules);
      expect(result.success).toBe(true);
    });
  });
});
