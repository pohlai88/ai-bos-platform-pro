import { EventEmitter } from 'events';
import { AuditLogger } from '@aibos/audit-logger';
import { LicenseVerifier } from './LicenseVerifier';
import { InAppPurchaseManager } from './InAppPurchaseManager';
import { RevenueTracker } from './RevenueTracker';
import {
  MonetizationConfig,
  MonetizationConfigSchema,
  License,
  Product,
  InAppPurchase,
  RevenueEvent,
  MonetizationAnalytics,
} from './types';

export class DeveloperMonetization extends EventEmitter {
  private auditLogger: AuditLogger;
  private config: MonetizationConfig;

  private licenseVerifier: LicenseVerifier;
  private inAppPurchaseManager: InAppPurchaseManager;
  private revenueTracker: RevenueTracker;

  private isInitialized = false;

  constructor(
    redisUrl: string,
    auditLogger: AuditLogger,
    stripeSecretKey: string,
    jwtSecret: string,
    config?: Partial<MonetizationConfig>
  ) {
    super();
    this.auditLogger = auditLogger;
    this.config = MonetizationConfigSchema.parse({
      licenseVerification: { enabled: true, checkInterval: 3600000, gracePeriod: 86400000 },
      inAppPurchases: { enabled: true, platforms: ['stripe'], commission: 0.1 },
      revenueTracking: { enabled: true, retentionDays: 2555, realTimeTracking: true },
      notifications: { enabled: true, lowBalanceThreshold: 10, paymentFailureAlerts: true },
      ...config,
    });

    this.licenseVerifier = new LicenseVerifier(
      redisUrl,
      auditLogger,
      jwtSecret,
      this.config.licenseVerification.checkInterval,
      this.config.licenseVerification.gracePeriod
    );

    this.inAppPurchaseManager = new InAppPurchaseManager(
      redisUrl,
      auditLogger,
      stripeSecretKey,
      this.config.inAppPurchases.commission
    );

    this.revenueTracker = new RevenueTracker(
      redisUrl,
      auditLogger,
      this.config.revenueTracking.retentionDays,
      this.config.revenueTracking.realTimeTracking
    );
  }

  /**
   * Initialize the monetization system
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Initialize components
      await this.licenseVerifier.initializeRedis();
      await this.inAppPurchaseManager.initializeRedis();
      await this.revenueTracker.initializeRedis();

      this.isInitialized = true;
      this.auditLogger.info('DeveloperMonetization initialized successfully');

      await this.auditLogger.log('monetization_initialized', {
        config: this.config,
      });
    } catch (error) {
      this.auditLogger.error('DeveloperMonetization initialization failed', { error });
      throw error;
    }
  }

  // License Management Methods

  /**
   * Create a license for an app
   */
  async createLicense(
    appId: string,
    userId: string,
    type: 'free' | 'basic' | 'pro' | 'enterprise' | 'custom',
    features: string[],
    expiresAt?: Date,
    metadata?: Record<string, unknown>
  ): Promise<License> {
    if (!this.config.licenseVerification.enabled) {
      throw new Error('License verification is disabled');
    }

    return await this.licenseVerifier.createLicense(
      appId,
      userId,
      type,
      features,
      expiresAt,
      metadata
    );
  }

  /**
   * Verify a license
   */
  async verifyLicense(
    licenseToken: string,
    appId: string,
    requiredFeatures?: string[]
  ): Promise<{ valid: boolean; license?: License; reason?: string }> {
    if (!this.config.licenseVerification.enabled) {
      return { valid: true };
    }

    return await this.licenseVerifier.verifyLicense(licenseToken, appId, requiredFeatures);
  }

  /**
   * Get licenses for an app
   */
  async getLicensesForApp(appId: string): Promise<License[]> {
    return await this.licenseVerifier.getLicensesForApp(appId);
  }

  /**
   * Get licenses for a user
   */
  async getLicensesForUser(userId: string): Promise<License[]> {
    return await this.licenseVerifier.getLicensesForUser(userId);
  }

  /**
   * Revoke a license
   */
  async revokeLicense(licenseId: string, reason?: string): Promise<void> {
    await this.licenseVerifier.revokeLicense(licenseId, reason);
  }

  // Product Management Methods

  /**
   * Create a product for in-app purchases
   */
  async createProduct(
    appId: string,
    name: string,
    description: string,
    type: 'consumable' | 'non_consumable' | 'subscription' | 'upgrade',
    price: number,
    currency: string = 'USD',
    features?: string[],
    metadata?: Record<string, unknown>
  ): Promise<Product> {
    if (!this.config.inAppPurchases.enabled) {
      throw new Error('In-app purchases are disabled');
    }

    return await this.inAppPurchaseManager.createProduct(
      appId,
      name,
      description,
      type,
      price,
      currency,
      features,
      metadata
    );
  }

  /**
   * Get products for an app
   */
  async getProductsForApp(appId: string): Promise<Product[]> {
    return await this.inAppPurchaseManager.getProductsForApp(appId);
  }

  /**
   * Get product by ID
   */
  async getProduct(productId: string): Promise<Product | null> {
    return await this.inAppPurchaseManager.getProduct(productId);
  }

  // Purchase Management Methods

  /**
   * Create a payment intent for a product
   */
  async createPaymentIntent(productId: string, userId: string, metadata?: Record<string, unknown>) {
    if (!this.config.inAppPurchases.enabled) {
      throw new Error('In-app purchases are disabled');
    }

    return await this.inAppPurchaseManager.createPaymentIntent(productId, userId, metadata);
  }

  /**
   * Process a purchase
   */
  async processPurchase(
    productId: string,
    userId: string,
    paymentIntentId: string,
    platform: 'stripe' | 'paypal' | 'apple' | 'google' = 'stripe',
    metadata?: Record<string, unknown>
  ): Promise<InAppPurchase | null> {
    if (!this.config.inAppPurchases.enabled) {
      throw new Error('In-app purchases are disabled');
    }

    const purchase = await this.inAppPurchaseManager.processPurchase(
      productId,
      userId,
      paymentIntentId,
      platform,
      metadata
    );

    if (purchase && this.config.revenueTracking.enabled) {
      // Track revenue event
      await this.revenueTracker.trackEvent(
        purchase.appId,
        purchase.userId,
        purchase.type === 'subscription' ? 'subscription' : 'purchase',
        purchase.amount,
        purchase.currency,
        purchase.platform,
        {
          productId: purchase.productId,
          purchaseId: purchase.id,
          ...metadata,
        }
      );
    }

    return purchase;
  }

  /**
   * Get purchases for a user
   */
  async getPurchasesForUser(userId: string, appId?: string): Promise<InAppPurchase[]> {
    return await this.inAppPurchaseManager.getPurchasesForUser(userId, appId);
  }

  /**
   * Refund a purchase
   */
  async refundPurchase(purchaseId: string, reason?: string): Promise<boolean> {
    const success = await this.inAppPurchaseManager.refundPurchase(purchaseId, reason);

    if (success && this.config.revenueTracking.enabled) {
      // Track refund event
      const purchase = await this.inAppPurchaseManager.getPurchase(purchaseId);
      if (purchase) {
        await this.revenueTracker.trackEvent(
          purchase.appId,
          purchase.userId,
          'refund',
          purchase.amount,
          purchase.currency,
          purchase.platform,
          {
            purchaseId: purchase.id,
            reason,
          }
        );
      }
    }

    return success;
  }

  // Revenue Tracking Methods

  /**
   * Track a revenue event
   */
  async trackRevenueEvent(
    appId: string,
    userId: string,
    type: 'purchase' | 'subscription' | 'refund' | 'commission',
    amount: number,
    currency: string = 'USD',
    platform: 'stripe' | 'paypal' | 'apple' | 'google' = 'stripe',
    metadata?: Record<string, unknown>
  ): Promise<RevenueEvent> {
    if (!this.config.revenueTracking.enabled) {
      throw new Error('Revenue tracking is disabled');
    }

    return await this.revenueTracker.trackEvent(
      appId,
      userId,
      type,
      amount,
      currency,
      platform,
      metadata
    );
  }

  /**
   * Get revenue summary
   */
  async getRevenueSummary(
    appId: string,
    period: 'daily' | 'weekly' | 'monthly' | 'yearly',
    startDate: Date,
    endDate: Date
  ) {
    if (!this.config.revenueTracking.enabled) {
      throw new Error('Revenue tracking is disabled');
    }

    return await this.revenueTracker.getRevenueSummary(appId, period, startDate, endDate);
  }

  /**
   * Get revenue analytics
   */
  async getRevenueAnalytics(
    appId: string,
    period: 'daily' | 'weekly' | 'monthly' | 'yearly',
    date: Date
  ): Promise<MonetizationAnalytics> {
    if (!this.config.revenueTracking.enabled) {
      throw new Error('Revenue tracking is disabled');
    }

    return await this.revenueTracker.getAnalytics(appId, period, date);
  }

  /**
   * Get real-time revenue metrics
   */
  async getRealTimeMetrics(appId: string) {
    if (!this.config.revenueTracking.enabled) {
      throw new Error('Revenue tracking is disabled');
    }

    return await this.revenueTracker.getRealTimeMetrics(appId);
  }

  // Statistics and Analytics Methods

  /**
   * Get comprehensive monetization statistics
   */
  async getMonetizationStats(appId?: string) {
    const [licenseStats, purchaseStats, revenueMetrics] = await Promise.all([
      this.licenseVerifier.getLicenseStats(appId),
      this.inAppPurchaseManager.getPurchaseStats(appId),
      appId ? this.revenueTracker.getRealTimeMetrics(appId) : null,
    ]);

    return {
      licenses: licenseStats,
      purchases: purchaseStats,
      revenue: revenueMetrics,
      config: this.config,
    };
  }

  /**
   * Export monetization data
   */
  async exportData(
    appId: string,
    startDate: Date,
    endDate: Date,
    format: 'json' | 'csv' = 'json'
  ): Promise<string> {
    if (!this.config.revenueTracking.enabled) {
      throw new Error('Revenue tracking is disabled');
    }

    return await this.revenueTracker.exportData(appId, startDate, endDate, format);
  }

  // Configuration Methods

  /**
   * Update monetization configuration
   */
  updateConfig(newConfig: Partial<MonetizationConfig>): void {
    this.config = MonetizationConfigSchema.parse({
      ...this.config,
      ...newConfig,
    });

    this.auditLogger.info('Monetization config updated', { newConfig });
  }

  /**
   * Get current configuration
   */
  getConfig(): MonetizationConfig {
    return this.config;
  }

  // Component Access Methods

  /**
   * Get license verifier instance
   */
  getLicenseVerifier(): LicenseVerifier {
    return this.licenseVerifier;
  }

  /**
   * Get in-app purchase manager instance
   */
  getInAppPurchaseManager(): InAppPurchaseManager {
    return this.inAppPurchaseManager;
  }

  /**
   * Get revenue tracker instance
   */
  getRevenueTracker(): RevenueTracker {
    return this.revenueTracker;
  }

  // Utility Methods

  /**
   * Check if a user has access to a feature
   */
  async hasFeatureAccess(userId: string, appId: string, feature: string): Promise<boolean> {
    const licenses = await this.getLicensesForUser(userId);
    const appLicense = licenses.find((license) => license.appId === appId);

    return appLicense?.features.includes(feature) || false;
  }

  /**
   * Check if a user has purchased a product
   */
  async hasPurchasedProduct(userId: string, productId: string): Promise<boolean> {
    const purchases = await this.getPurchasesForUser(userId);
    return purchases.some(
      (purchase) => purchase.productId === productId && purchase.status === 'completed'
    );
  }

  /**
   * Get user's active subscriptions
   */
  async getActiveSubscriptions(userId: string, appId?: string): Promise<InAppPurchase[]> {
    const purchases = await this.getPurchasesForUser(userId, appId);
    return purchases.filter(
      (purchase) =>
        purchase.type === 'subscription' &&
        purchase.status === 'completed' &&
        (!purchase.expiresAt || purchase.expiresAt > new Date())
    );
  }

  /**
   * Clean up old data
   */
  async cleanup(): Promise<void> {
    await Promise.all([this.revenueTracker.cleanup()]);

    this.auditLogger.info('Monetization cleanup completed');
  }

  /**
   * Shutdown the monetization system
   */
  async shutdown(): Promise<void> {
    try {
      await Promise.all([
        this.licenseVerifier.disconnect(),
        this.inAppPurchaseManager.disconnect(),
        this.revenueTracker.disconnect(),
      ]);

      this.isInitialized = false;
      this.auditLogger.info('DeveloperMonetization shutdown completed');

      await this.auditLogger.log('monetization_shutdown', {});
    } catch (error) {
      this.auditLogger.error('DeveloperMonetization shutdown failed', { error });
      throw error;
    }
  }
}
