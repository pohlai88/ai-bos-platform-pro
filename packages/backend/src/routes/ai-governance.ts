import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { AIGovernor } from '@ai-bos/ai-governor';
import { HttpError, validateRequest } from '@ai-bos/shared-infrastructure';
import {
  AuthenticatedRequest,
  createAuthMiddleware,
  createPermissionMiddleware,
} from '../middleware/auth';

const router = Router();

// Validation schemas
const QuerySchema = z.object({
  query: z.string().min(1).max(1000),
  context: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

const ValidationRulesSchema = z.object({
  maxResponseLength: z.number().positive().optional(),
  minConfidence: z.number().min(0).max(1).optional(),
  requiredSources: z.boolean().optional(),
  prohibitedContent: z.array(z.string()).optional(),
  allowedDomains: z.array(z.string()).optional(),
  contentFilters: z.array(z.string()).optional(),
});

const TimeRangeSchema = z.object({
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
});

// Initialize AIGovernor
const aiGovernor = new AIGovernor({
  validationRules: {
    maxResponseLength: 10000,
    minConfidence: 0.7,
    requiredSources: false,
    prohibitedContent: ['sensitive', 'confidential', 'secret'],
    contentFilters: ['personal', 'private', 'internal'],
  },
  auditEnabled: true,
  maxRetries: 3,
});

/**
 * POST /ai/query
 * Process AI query with governance
 */
router.post(
  '/query',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:query', 'execute', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { query, context, metadata } = validateRequest(req, QuerySchema);

      if (!req.user) {
        throw HttpError.unauthorized('User not found');
      }

      // Create query object
      const queryObj = {
        id: crypto.randomUUID(),
        userId: req.user.userId,
        tenantId: req.user.tenantId,
        query,
        context,
        metadata,
        timestamp: new Date().toISOString(),
      };

      // Create manifest context
      const manifestContext = {
        manifestId: crypto.randomUUID(),
        version: '1.0.0',
        permissions: req.user.permissions,
        policies: {},
        constraints: {},
      };

      // Process query with governance
      const response = await aiGovernor.processQuery(queryObj, manifestContext);

      res.json({
        success: true,
        data: {
          queryId: queryObj.id,
          response: {
            id: response.id,
            content: response.content,
            confidence: response.confidence,
            sources: response.sources,
            timestamp: response.timestamp,
          },
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Query processing failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * POST /ai/validate-response
 * Validate AI response against governance rules
 */
router.post(
  '/validate-response',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'validate', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { response, rules } = req.body;

      if (!response || !response.content) {
        throw HttpError.badRequest('Response content is required');
      }

      const validationRules = rules
        ? ValidationRulesSchema.parse(rules)
        : aiGovernor.getValidationRules();

      // Create response object
      const responseObj = {
        id: crypto.randomUUID(),
        queryId: response.queryId || crypto.randomUUID(),
        content: response.content,
        confidence: response.confidence || 0.8,
        sources: response.sources || [],
        timestamp: new Date().toISOString(),
        metadata: response.metadata || {},
      };

      // Validate response
      const validationResult = await aiGovernor.validateResponse(responseObj, validationRules);

      res.json({
        success: true,
        data: {
          valid: validationResult.valid,
          errors: validationResult.errors,
          warnings: validationResult.warnings,
          confidence: validationResult.confidence,
          compliance: validationResult.compliance,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Response validation failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * GET /ai/audit-logs
 * Get audit logs for governance decisions
 */
router.get(
  '/audit-logs',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'audit', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { start, end, userId, tenantId } = req.query;

      const timeRange = TimeRangeSchema.parse({
        start: start as string,
        end: end as string,
      });

      const logs = await aiGovernor.getAuditLogs(
        timeRange.start,
        timeRange.end,
        userId as string,
        tenantId as string
      );

      res.json({
        success: true,
        data: {
          logs,
          count: logs.length,
          timeRange,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to retrieve audit logs', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * GET /ai/governance-stats
 * Get governance statistics
 */
router.get(
  '/governance-stats',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'stats', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { start, end } = req.query;

      const timeRange = TimeRangeSchema.parse({
        start: start as string,
        end: end as string,
      });

      const stats = await aiGovernor.getGovernanceStats(timeRange);

      res.json({
        success: true,
        data: {
          stats,
          timeRange,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to retrieve governance statistics', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * PUT /ai/validation-rules
 * Update validation rules
 */
router.put(
  '/validation-rules',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'configure', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const rules = validateRequest(req, ValidationRulesSchema);

      aiGovernor.updateValidationRules(rules);

      res.json({
        success: true,
        data: {
          rules: aiGovernor.getValidationRules(),
        },
        message: 'Validation rules updated successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to update validation rules', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * GET /ai/validation-rules
 * Get current validation rules
 */
router.get(
  '/validation-rules',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'read', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const rules = aiGovernor.getValidationRules();

      res.json({
        success: true,
        data: {
          rules,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to get validation rules', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * PUT /ai/audit-settings
 * Update audit settings
 */
router.put(
  '/audit-settings',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'configure', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { auditEnabled } = req.body;

      if (typeof auditEnabled !== 'boolean') {
        throw HttpError.badRequest('auditEnabled must be a boolean');
      }

      aiGovernor.setAuditEnabled(auditEnabled);

      res.json({
        success: true,
        data: {
          auditEnabled: aiGovernor.isAuditEnabled(),
        },
        message: 'Audit settings updated successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to update audit settings', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

/**
 * GET /ai/audit-settings
 * Get current audit settings
 */
router.get(
  '/audit-settings',
  createAuthMiddleware({
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
    requireAuth: true,
  }),
  createPermissionMiddleware('ai:govern', 'read', {
    jwtSecret: process.env.JWT_SECRET || 'default-secret-key',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      res.json({
        success: true,
        data: {
          auditEnabled: aiGovernor.isAuditEnabled(),
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to get audit settings', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
);

export default router;
