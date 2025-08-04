import { AuditLogger } from '@aibos/audit-logger';
// Logger removed - using console instead
import {
  ErrorCategory,
  ErrorClassification,
  ClassifiedError,
  ErrorClassificationSchema,
  ClassifiedErrorSchema,
} from './types';

export class ErrorClassifier {
  private auditLogger: AuditLogger;
  // Logger removed - using console instead
  private classificationRules: Map<string, ErrorClassification> = new Map();
  private retryStrategies: Map<ErrorCategory, () => Promise<boolean>> = new Map();

  constructor(auditLogger: AuditLogger) {
    this.auditLogger = auditLogger;
    // Logger initialization removed
    this.initializeDefaultRules();
    this.initializeRetryStrategies();
  }

  /**
   * Classify an error and provide actionable insights
   */
  async classifyError(error: unknown, context?: Record<string, unknown>): Promise<ClassifiedError> {
    const errorMessage = this.extractErrorMessage(error);
    const classification = this.determineClassification(errorMessage, error);

    const classifiedError: ClassifiedError = {
      originalError: error,
      classification,
      timestamp: new Date(),
      context,
    };

    // Validate the classified error
    const validated = ClassifiedErrorSchema.parse(classifiedError);

    // Log the classification
    await this.auditLogger.log('error_classified', {
      errorMessage,
      category: classification.category,
      severity: classification.severity,
      userActionable: classification.userActionable,
      retryable: classification.retryable,
      suggestions: classification.suggestions,
    });

    console.log('Error classified', {
      errorMessage,
      category: classification.category,
      severity: classification.severity,
    });

    return validated;
  }

  /**
   * Add a custom classification rule
   */
  addClassificationRule(pattern: string, classification: ErrorClassification): void {
    const validated = ErrorClassificationSchema.parse(classification);
    this.classificationRules.set(pattern, validated);
    console.log('Classification rule added', { pattern, classification: validated });
  }

  /**
   * Get classification for a specific error pattern
   */
  getClassification(pattern: string): ErrorClassification | undefined {
    return this.classificationRules.get(pattern);
  }

  /**
   * Attempt automatic retry for a classified error
   */
  async attemptRetry(
    classifiedError: ClassifiedError,
    maxRetries: number = 3
  ): Promise<{ success: boolean; attempts: number; lastError?: unknown }> {
    if (!classifiedError.classification.retryable) {
      return { success: false, attempts: 0 };
    }

    const retryStrategy = this.retryStrategies.get(classifiedError.classification.category);
    if (!retryStrategy) {
      return { success: false, attempts: 0 };
    }

    let attempts = 0;
    let lastError: unknown;

    while (attempts < maxRetries) {
      attempts++;

      try {
        const success = await retryStrategy();
        if (success) {
          await this.auditLogger.log('retry_successful', {
            errorCategory: classifiedError.classification.category,
            attempts,
            originalError: this.extractErrorMessage(classifiedError.originalError),
          });

          return { success: true, attempts };
        }
      } catch (error) {
        lastError = error;
        console.warn('Retry attempt failed', {
          attempt: attempts,
          error: error instanceof Error ? error.message : String(error),
        });
      }

      // Exponential backoff
      if (attempts < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempts - 1), 10000);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    await this.auditLogger.log('retry_failed', {
      errorCategory: classifiedError.classification.category,
      attempts,
      maxRetries,
      lastError: lastError instanceof Error ? lastError.message : String(lastError),
    });

    return { success: false, attempts, lastError };
  }

  /**
   * Get suggestions for error resolution
   */
  getSuggestions(classifiedError: ClassifiedError): string[] {
    const suggestions = classifiedError.classification.suggestions || [];

    // Add category-specific suggestions
    const categorySuggestions = this.getCategorySuggestions(
      classifiedError.classification.category
    );

    return [...suggestions, ...categorySuggestions];
  }

  /**
   * Get error statistics by category
   */
  async getErrorStats(hours: number = 24): Promise<{
    totalErrors: number;
    errorsByCategory: Record<ErrorCategory, number>;
    errorsBySeverity: Record<string, number>;
    mostCommonErrors: Array<{ error: string; count: number }>;
  }> {
    // This would typically query the audit log
    // For now, return mock data
    return {
      totalErrors: 0,
      errorsByCategory: {
        validation: 0,
        authentication: 0,
        authorization: 0,
        resource: 0,
        network: 0,
        database: 0,
        external_service: 0,
        internal: 0,
        unknown: 0,
      },
      errorsBySeverity: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      },
      mostCommonErrors: [],
    };
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    if (error && typeof error === 'object' && 'message' in error) {
      return String((error as any).message);
    }
    return String(error);
  }

  private determineClassification(
    errorMessage: string,
    originalError: unknown
  ): ErrorClassification {
    // Check custom rules first
    for (const [pattern, classification] of this.classificationRules) {
      if (errorMessage.includes(pattern) || errorMessage.match(new RegExp(pattern, 'i'))) {
        return classification;
      }
    }

    // Apply default classification rules
    const lowerMessage = errorMessage.toLowerCase();

    // Validation errors
    if (
      lowerMessage.includes('validation') ||
      lowerMessage.includes('invalid') ||
      lowerMessage.includes('required') ||
      lowerMessage.includes('format')
    ) {
      return {
        category: 'validation',
        severity: 'low',
        userActionable: true,
        retryable: false,
        suggestions: [
          'Check input data format and required fields',
          'Validate data before submission',
          'Review error details for specific validation rules',
        ],
      };
    }

    // Authentication errors
    if (
      lowerMessage.includes('unauthorized') ||
      lowerMessage.includes('authentication') ||
      lowerMessage.includes('token') ||
      lowerMessage.includes('login')
    ) {
      return {
        category: 'authentication',
        severity: 'medium',
        userActionable: true,
        retryable: true,
        suggestions: [
          'Check credentials and authentication tokens',
          'Verify session is still valid',
          'Re-authenticate if necessary',
        ],
      };
    }

    // Authorization errors
    if (
      lowerMessage.includes('forbidden') ||
      lowerMessage.includes('permission') ||
      lowerMessage.includes('access denied') ||
      lowerMessage.includes('insufficient')
    ) {
      return {
        category: 'authorization',
        severity: 'medium',
        userActionable: true,
        retryable: false,
        suggestions: [
          'Check user permissions and roles',
          'Contact administrator for access',
          'Verify resource ownership',
        ],
      };
    }

    // Resource errors
    if (
      lowerMessage.includes('not found') ||
      lowerMessage.includes('resource') ||
      lowerMessage.includes('file') ||
      lowerMessage.includes('path')
    ) {
      return {
        category: 'resource',
        severity: 'medium',
        userActionable: true,
        retryable: false,
        suggestions: [
          'Verify resource exists and is accessible',
          'Check file paths and URLs',
          'Ensure proper resource permissions',
        ],
      };
    }

    // Network errors
    if (
      lowerMessage.includes('network') ||
      lowerMessage.includes('connection') ||
      lowerMessage.includes('timeout') ||
      lowerMessage.includes('dns')
    ) {
      return {
        category: 'network',
        severity: 'high',
        userActionable: false,
        retryable: true,
        suggestions: [
          'Check network connectivity',
          'Verify service endpoints',
          'Retry operation after network stabilizes',
        ],
      };
    }

    // Database errors
    if (
      lowerMessage.includes('database') ||
      lowerMessage.includes('sql') ||
      lowerMessage.includes('connection') ||
      lowerMessage.includes('query')
    ) {
      return {
        category: 'database',
        severity: 'high',
        userActionable: false,
        retryable: true,
        suggestions: [
          'Check database connectivity',
          'Verify database permissions',
          'Review query syntax and data integrity',
        ],
      };
    }

    // External service errors
    if (
      lowerMessage.includes('api') ||
      lowerMessage.includes('service') ||
      lowerMessage.includes('external') ||
      lowerMessage.includes('third-party')
    ) {
      return {
        category: 'external_service',
        severity: 'medium',
        userActionable: false,
        retryable: true,
        suggestions: [
          'Check external service status',
          'Verify API credentials and limits',
          'Retry operation after service recovery',
        ],
      };
    }

    // Internal errors
    if (
      lowerMessage.includes('internal') ||
      lowerMessage.includes('server') ||
      lowerMessage.includes('500') ||
      lowerMessage.includes('exception')
    ) {
      return {
        category: 'internal',
        severity: 'critical',
        userActionable: false,
        retryable: true,
        suggestions: [
          'Contact system administrator',
          'Check system logs for details',
          'Retry operation after system recovery',
        ],
      };
    }

    // Unknown errors
    return {
      category: 'unknown',
      severity: 'medium',
      userActionable: false,
      retryable: true,
      suggestions: [
        'Review error details and context',
        'Check system logs for more information',
        'Contact support if issue persists',
      ],
    };
  }

  private initializeDefaultRules(): void {
    // Add some default classification rules
    this.addClassificationRule('ECONNREFUSED', {
      category: 'network',
      severity: 'high',
      userActionable: false,
      retryable: true,
      suggestions: ['Check if the service is running', 'Verify network connectivity'],
    });

    this.addClassificationRule('ENOTFOUND', {
      category: 'network',
      severity: 'medium',
      userActionable: false,
      retryable: true,
      suggestions: ['Check DNS resolution', 'Verify hostname or URL'],
    });

    this.addClassificationRule('ETIMEDOUT', {
      category: 'network',
      severity: 'medium',
      userActionable: false,
      retryable: true,
      suggestions: ['Check network latency', 'Increase timeout settings if appropriate'],
    });
  }

  private initializeRetryStrategies(): void {
    // Authentication retry strategy
    this.retryStrategies.set('authentication', async () => {
      // TODO: Implement authentication retry logic
      console.log('Attempting authentication retry');
      return false;
    });

    // Network retry strategy
    this.retryStrategies.set('network', async () => {
      // TODO: Implement network retry logic
      console.log('Attempting network retry');
      return false;
    });

    // Database retry strategy
    this.retryStrategies.set('database', async () => {
      // TODO: Implement database retry logic
      console.log('Attempting database retry');
      return false;
    });

    // External service retry strategy
    this.retryStrategies.set('external_service', async () => {
      // TODO: Implement external service retry logic
      console.log('Attempting external service retry');
      return false;
    });

    // Internal retry strategy
    this.retryStrategies.set('internal', async () => {
      // TODO: Implement internal retry logic
      console.log('Attempting internal retry');
      return false;
    });
  }

  private getCategorySuggestions(category: ErrorCategory): string[] {
    const categorySuggestions: Record<ErrorCategory, string[]> = {
      validation: ['Review input validation rules', 'Check data types and formats'],
      authentication: ['Verify credentials are correct', 'Check token expiration'],
      authorization: ['Review user permissions', 'Check role assignments'],
      resource: ['Verify resource exists', 'Check access permissions'],
      network: ['Test network connectivity', 'Check firewall settings'],
      database: ['Verify database connection', 'Check query syntax'],
      external_service: ['Check service status page', 'Verify API credentials'],
      internal: ['Check system logs', 'Contact system administrator'],
      unknown: ['Review error context', 'Check system documentation'],
    };

    return categorySuggestions[category] || [];
  }
}
