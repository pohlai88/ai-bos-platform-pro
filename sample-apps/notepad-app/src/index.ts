import { SecurityContext } from '@aibos/security-context';
import { StateBus } from '@aibos/state-bus';
import { AuditLogger } from '@aibos/audit-logger';
import { RuntimeProtector } from '@aibos/runtime-protection';
import { DeveloperMonetization } from '@aibos/monetization';

/**
 * AI-BOS Notepad Application
 *
 * This sample application demonstrates how all the AI-BOS platform components
 * work together to create a fully functional, sandboxed application.
 */
export class NotepadApp {
  private appId: string;
  private userId: string;
  private securityContext: SecurityContext;
  private stateBus: StateBus;
  private auditLogger: AuditLogger;
  private runtimeProtector: RuntimeProtector;
  private monetization: DeveloperMonetization;
  private store: any;

  constructor(appId: string, userId: string) {
    this.appId = appId;
    this.userId = userId;
    this.initializePlatformComponents();
  }

  /**
   * Initialize all platform components
   */
  private async initializePlatformComponents(): Promise<void> {
    console.log('🔧 Initializing Notepad App with AI-BOS Platform...');

    // 1. Initialize Security Context
    this.securityContext = new SecurityContext(this.appId, this.userId, {
      maxMemory: '256MB',
      maxCpu: '25%',
      maxApiCalls: 500,
      maxStorage: '50MB',
    });

    // 2. Initialize State Bus
    this.stateBus = StateBus.getInstance({
      redisUrl: 'redis://localhost:6379',
      maxStateSize: 512 * 1024, // 512KB
      defaultTtl: 1800, // 30 minutes
      enablePersistence: true,
      enableSharing: false, // Notepad doesn't need sharing
    });

    // 3. Initialize Audit Logger
    this.auditLogger = new AuditLogger({
      redisUrl: 'redis://localhost:6379',
      supabaseUrl: process.env.SUPABASE_URL || 'https://your-project.supabase.co',
      supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-key',
      batchSize: 50,
      flushInterval: 3000,
      retentionDays: 30,
    });

    // 4. Initialize Runtime Protector
    this.runtimeProtector = new RuntimeProtector({
      redisUrl: 'redis://localhost:6379',
      maxCrashesPerHour: 5,
      rateLimitWindow: 60000,
      rateLimitMax: 100,
      errorClassificationEnabled: true,
    });

    // 5. Initialize Monetization (for premium features)
    this.monetization = new DeveloperMonetization(
      'redis://localhost:6379',
      this.auditLogger,
      console,
      process.env.STRIPE_SECRET_KEY || 'sk_test_...',
      process.env.JWT_SECRET || 'your-jwt-secret'
    );

    // 6. Create app store
    this.store = await this.stateBus.createStore(this.appId, {
      documents: [],
      settings: {
        theme: 'light',
        fontSize: 14,
        autoSave: true,
        spellCheck: false,
      },
      recentFiles: [],
      currentDocument: null,
    });

    console.log('✅ Notepad App initialized with AI-BOS Platform');
  }

  /**
   * Create a new document
   */
  async createDocument(name: string, content: string = ''): Promise<string> {
    try {
      // 1. Check permissions
      const hasWritePermission = await this.securityContext.checkPermission('storage', 'write');
      if (!hasWritePermission) {
        throw new Error('Insufficient permissions to create document');
      }

      // 2. Enforce quota
      const quotaCheck = await this.securityContext.enforceQuota('api_calls');
      if (!quotaCheck.allowed) {
        throw new Error('API call quota exceeded');
      }

      // 3. Create document
      const documentId = `doc_${Date.now()}`;
      const document = {
        id: documentId,
        name,
        content,
        createdAt: new Date(),
        updatedAt: new Date(),
        size: content.length,
      };

      // 4. Update state
      const currentDocuments = (await this.store.getState('documents')) || [];
      await this.store.setState('documents', [...currentDocuments, document]);

      // 5. Log activity
      await this.auditLogger.log('document_created', {
        appId: this.appId,
        userId: this.userId,
        documentId,
        documentName: name,
        documentSize: content.length,
        timestamp: new Date(),
      });

      // 6. Track usage
      await this.runtimeProtector.trackUsage(this.appId, 'api_calls', 1);

      console.log(`✅ Document created: ${name}`);
      return documentId;
    } catch (error) {
      // Report crash/error
      await this.runtimeProtector.reportCrash({
        appId: this.appId,
        error: error as Error,
        stackTrace: (error as Error).stack || '',
        timestamp: new Date(),
        context: { action: 'create_document', documentName: name },
      });

      throw error;
    }
  }

  /**
   * Save document content
   */
  async saveDocument(documentId: string, content: string): Promise<void> {
    try {
      // 1. Check permissions
      const hasWritePermission = await this.securityContext.checkPermission('storage', 'write');
      if (!hasWritePermission) {
        throw new Error('Insufficient permissions to save document');
      }

      // 2. Enforce quota
      const quotaCheck = await this.securityContext.enforceQuota('api_calls');
      if (!quotaCheck.allowed) {
        throw new Error('API call quota exceeded');
      }

      // 3. Update document
      const documents = (await this.store.getState('documents')) || [];
      const documentIndex = documents.findIndex((doc: any) => doc.id === documentId);

      if (documentIndex === -1) {
        throw new Error('Document not found');
      }

      documents[documentIndex] = {
        ...documents[documentIndex],
        content,
        updatedAt: new Date(),
        size: content.length,
      };

      await this.store.setState('documents', documents);

      // 4. Log activity
      await this.auditLogger.log('document_saved', {
        appId: this.appId,
        userId: this.userId,
        documentId,
        documentName: documents[documentIndex].name,
        documentSize: content.length,
        timestamp: new Date(),
      });

      // 5. Track usage
      await this.runtimeProtector.trackUsage(this.appId, 'api_calls', 1);

      console.log(`✅ Document saved: ${documents[documentIndex].name}`);
    } catch (error) {
      // Report crash/error
      await this.runtimeProtector.reportCrash({
        appId: this.appId,
        error: error as Error,
        stackTrace: (error as Error).stack || '',
        timestamp: new Date(),
        context: { action: 'save_document', documentId },
      });

      throw error;
    }
  }

  /**
   * Get document content
   */
  async getDocument(documentId: string): Promise<any> {
    try {
      // 1. Check permissions
      const hasReadPermission = await this.securityContext.checkPermission('storage', 'read');
      if (!hasReadPermission) {
        throw new Error('Insufficient permissions to read document');
      }

      // 2. Enforce quota
      const quotaCheck = await this.securityContext.enforceQuota('api_calls');
      if (!quotaCheck.allowed) {
        throw new Error('API call quota exceeded');
      }

      // 3. Get document
      const documents = (await this.store.getState('documents')) || [];
      const document = documents.find((doc: any) => doc.id === documentId);

      if (!document) {
        throw new Error('Document not found');
      }

      // 4. Log activity
      await this.auditLogger.log('document_accessed', {
        appId: this.appId,
        userId: this.userId,
        documentId,
        documentName: document.name,
        timestamp: new Date(),
      });

      // 5. Track usage
      await this.runtimeProtector.trackUsage(this.appId, 'api_calls', 1);

      return document;
    } catch (error) {
      // Report crash/error
      await this.runtimeProtector.reportCrash({
        appId: this.appId,
        error: error as Error,
        stackTrace: (error as Error).stack || '',
        timestamp: new Date(),
        context: { action: 'get_document', documentId },
      });

      throw error;
    }
  }

  /**
   * List all documents
   */
  async listDocuments(): Promise<any[]> {
    try {
      // 1. Check permissions
      const hasReadPermission = await this.securityContext.checkPermission('storage', 'read');
      if (!hasReadPermission) {
        throw new Error('Insufficient permissions to list documents');
      }

      // 2. Enforce quota
      const quotaCheck = await this.securityContext.enforceQuota('api_calls');
      if (!quotaCheck.allowed) {
        throw new Error('API call quota exceeded');
      }

      // 3. Get documents
      const documents = (await this.store.getState('documents')) || [];

      // 4. Log activity
      await this.auditLogger.log('documents_listed', {
        appId: this.appId,
        userId: this.userId,
        documentCount: documents.length,
        timestamp: new Date(),
      });

      // 5. Track usage
      await this.runtimeProtector.trackUsage(this.appId, 'api_calls', 1);

      return documents;
    } catch (error) {
      // Report crash/error
      await this.runtimeProtector.reportCrash({
        appId: this.appId,
        error: error as Error,
        stackTrace: (error as Error).stack || '',
        timestamp: new Date(),
        context: { action: 'list_documents' },
      });

      throw error;
    }
  }

  /**
   * Update app settings
   */
  async updateSettings(settings: any): Promise<void> {
    try {
      // 1. Check permissions
      const hasWritePermission = await this.securityContext.checkPermission('storage', 'write');
      if (!hasWritePermission) {
        throw new Error('Insufficient permissions to update settings');
      }

      // 2. Enforce quota
      const quotaCheck = await this.securityContext.enforceQuota('api_calls');
      if (!quotaCheck.allowed) {
        throw new Error('API call quota exceeded');
      }

      // 3. Update settings
      const currentSettings = (await this.store.getState('settings')) || {};
      await this.store.setState('settings', { ...currentSettings, ...settings });

      // 4. Log activity
      await this.auditLogger.log('settings_updated', {
        appId: this.appId,
        userId: this.userId,
        settings,
        timestamp: new Date(),
      });

      // 5. Track usage
      await this.runtimeProtector.trackUsage(this.appId, 'api_calls', 1);

      console.log('✅ Settings updated');
    } catch (error) {
      // Report crash/error
      await this.runtimeProtector.reportCrash({
        appId: this.appId,
        error: error as Error,
        stackTrace: (error as Error).stack || '',
        timestamp: new Date(),
        context: { action: 'update_settings', settings },
      });

      throw error;
    }
  }

  /**
   * Get app statistics
   */
  async getStatistics(): Promise<any> {
    try {
      // 1. Check permissions
      const hasReadPermission = await this.securityContext.checkPermission('storage', 'read');
      if (!hasReadPermission) {
        throw new Error('Insufficient permissions to get statistics');
      }

      // 2. Enforce quota
      const quotaCheck = await this.securityContext.enforceQuota('api_calls');
      if (!quotaCheck.allowed) {
        throw new Error('API call quota exceeded');
      }

      // 3. Get statistics
      const documents = (await this.store.getState('documents')) || [];
      const settings = (await this.store.getState('settings')) || {};

      const statistics = {
        totalDocuments: documents.length,
        totalSize: documents.reduce((sum: number, doc: any) => sum + doc.size, 0),
        averageDocumentSize:
          documents.length > 0
            ? documents.reduce((sum: number, doc: any) => sum + doc.size, 0) / documents.length
            : 0,
        settings,
        lastUpdated:
          documents.length > 0
            ? Math.max(...documents.map((doc: any) => new Date(doc.updatedAt).getTime()))
            : null,
      };

      // 4. Log activity
      await this.auditLogger.log('statistics_accessed', {
        appId: this.appId,
        userId: this.userId,
        statistics,
        timestamp: new Date(),
      });

      // 5. Track usage
      await this.runtimeProtector.trackUsage(this.appId, 'api_calls', 1);

      return statistics;
    } catch (error) {
      // Report crash/error
      await this.runtimeProtector.reportCrash({
        appId: this.appId,
        error: error as Error,
        stackTrace: (error as Error).stack || '',
        timestamp: new Date(),
        context: { action: 'get_statistics' },
      });

      throw error;
    }
  }

  /**
   * Check premium features (monetization)
   */
  async checkPremiumFeatures(): Promise<any> {
    try {
      // 1. Check if user has premium license
      const license = await this.monetization.getUserLicense(this.userId, this.appId);

      if (license && license.valid) {
        return {
          hasPremium: true,
          features: license.features,
          expiresAt: license.expiresAt,
        };
      }

      return {
        hasPremium: false,
        features: [],
        expiresAt: null,
      };
    } catch (error) {
      console.error('Error checking premium features:', error);
      return {
        hasPremium: false,
        features: [],
        expiresAt: null,
      };
    }
  }

  /**
   * Get performance metrics
   */
  async getPerformanceMetrics(): Promise<any> {
    try {
      const metrics = await this.securityContext.getPerformanceMetrics();
      return metrics;
    } catch (error) {
      console.error('Error getting performance metrics:', error);
      return null;
    }
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    console.log('🧹 Cleaning up Notepad App...');

    try {
      await this.auditLogger.disconnect();
      await this.runtimeProtector.disconnect();
      await this.monetization.disconnect();

      console.log('✅ Notepad App cleanup completed');
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }
}

/**
 * Example usage of the Notepad App
 */
export async function runNotepadApp(): Promise<void> {
  console.log('📝 Starting AI-BOS Notepad App Demo...');

  const app = new NotepadApp('notepad-app', 'user-123');

  try {
    // Create some documents
    const doc1Id = await app.createDocument('Welcome.txt', 'Welcome to AI-BOS Notepad!');
    const doc2Id = await app.createDocument('Notes.txt', 'This is a sample note.');

    // List documents
    const documents = await app.listDocuments();
    console.log(
      '📋 Documents:',
      documents.map((doc: any) => doc.name)
    );

    // Get a document
    const doc1 = await app.getDocument(doc1Id);
    console.log('📄 Document content:', doc1.content);

    // Update settings
    await app.updateSettings({ theme: 'dark', fontSize: 16 });

    // Get statistics
    const stats = await app.getStatistics();
    console.log('📊 Statistics:', stats);

    // Check premium features
    const premium = await app.checkPremiumFeatures();
    console.log('⭐ Premium features:', premium);

    // Get performance metrics
    const metrics = await app.getPerformanceMetrics();
    console.log('⚡ Performance metrics:', metrics);

    console.log('✅ Notepad App demo completed successfully!');
  } catch (error) {
    console.error('❌ Error in Notepad App demo:', error);
  } finally {
    await app.cleanup();
  }
}

// Export for use in other files
export { NotepadApp };
