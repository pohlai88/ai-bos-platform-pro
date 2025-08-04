import { createClient } from 'redis';
import Stripe from 'stripe';
import { AuditLogger } from '@aibos/audit-logger';
import {
  InAppPurchase,
  Product,
  PurchaseStatus,
  PurchaseType,
  InAppPurchaseSchema,
  ProductSchema,
  PaymentIntent,
} from './types';

export class InAppPurchaseManager {
  private redis: ReturnType<typeof createClient>;
  private auditLogger: AuditLogger;
  private stripe: Stripe;
  private commission: number;

  constructor(
    redisUrl: string,
    auditLogger: AuditLogger,
    stripeSecretKey: string,
    commission: number = 0.1 // 10% commission
  ) {
    this.redis = createClient({ url: redisUrl });
    this.auditLogger = auditLogger;
    this.stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2023-10-16',
    });
    this.commission = commission;
    this.initializeRedis();
  }

  async initializeRedis(): Promise<void> {
    try {
      await this.redis.connect();
      console.log('InAppPurchaseManager: Redis connected');
    } catch (error) {
      console.error('InAppPurchaseManager: Failed to connect to Redis', { error });
      throw error;
    }
  }

  /**
   * Create a new product
   */
  async createProduct(
    appId: string,
    name: string,
    description: string,
    type: PurchaseType,
    price: number,
    currency: string = 'USD',
    features?: string[],
    metadata?: Record<string, unknown>
  ): Promise<Product> {
    const product: Product = {
      id: this.generateProductId(),
      appId,
      name,
      description,
      type,
      price,
      currency,
      features,
      metadata,
    };

    const validated = ProductSchema.parse(product);

    // Store in Redis
    await this.storeProduct(validated);

    // Create Stripe product if it's a paid product
    if (price > 0) {
      try {
        const stripeProduct = await this.stripe.products.create({
          name: `${appId}: ${name}`,
          description,
          metadata: {
            appId,
            productId: validated.id,
            type,
          },
        });

        // Create Stripe price
        await this.stripe.prices.create({
          product: stripeProduct.id,
          unit_amount: Math.round(price * 100), // Convert to cents
          currency: currency.toLowerCase(),
          metadata: {
            appId,
            productId: validated.id,
          },
        });

        console.log('Stripe product created', {
          productId: validated.id,
          stripeProductId: stripeProduct.id,
        });
      } catch (error) {
        console.error('Failed to create Stripe product', { error, productId: validated.id });
      }
    }

    await this.auditLogger.log('product_created', {
      productId: validated.id,
      appId,
      name,
      type,
      price,
      currency,
    });

    console.log('Product created', {
      productId: validated.id,
      appId,
      name,
      type,
      price,
    });

    return validated;
  }

  /**
   * Get product by ID
   */
  async getProduct(productId: string): Promise<Product | null> {
    try {
      const productData = await this.redis.get(`product:${productId}`);
      if (!productData) {
        return null;
      }

      return ProductSchema.parse(JSON.parse(productData));
    } catch (error) {
      console.error('Failed to get product', { productId, error });
      return null;
    }
  }

  /**
   * Get products for an app
   */
  async getProductsForApp(appId: string): Promise<Product[]> {
    try {
      const pattern = `product:${appId}:*`;
      const keys = await this.redis.keys(pattern);

      const products: Product[] = [];

      for (const key of keys) {
        const productData = await this.redis.get(key);
        if (productData) {
          const product = ProductSchema.parse(JSON.parse(productData));
          products.push(product);
        }
      }

      return products;
    } catch (error) {
      console.error('Failed to get products for app', { appId, error });
      return [];
    }
  }

  /**
   * Create a payment intent for a product
   */
  async createPaymentIntent(
    productId: string,
    userId: string,
    metadata?: Record<string, unknown>
  ): Promise<PaymentIntent | null> {
    try {
      const product = await this.getProduct(productId);
      if (!product) {
        throw new Error('Product not found');
      }

      if (product.price <= 0) {
        // Free product - create a mock payment intent
        return {
          id: `pi_free_${Date.now()}`,
          amount: 0,
          currency: product.currency,
          status: 'succeeded',
          metadata: { productId, userId, ...metadata },
        };
      }

      // Create Stripe payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(product.price * 100), // Convert to cents
        currency: product.currency.toLowerCase(),
        metadata: {
          productId,
          userId,
          appId: product.appId,
          ...metadata,
        },
      });

      return {
        id: paymentIntent.id,
        amount: paymentIntent.amount / 100, // Convert from cents
        currency: paymentIntent.currency.toUpperCase(),
        status:
          paymentIntent.status === 'canceled'
            ? 'cancelled'
            : paymentIntent.status === 'processing'
              ? 'pending'
              : paymentIntent.status === 'requires_action'
                ? 'pending'
                : paymentIntent.status === 'requires_capture'
                  ? 'pending'
                  : paymentIntent.status === 'requires_confirmation'
                    ? 'pending'
                    : paymentIntent.status === 'requires_payment_method'
                      ? 'pending'
                      : paymentIntent.status,
        clientSecret: paymentIntent.client_secret || undefined,
        metadata: paymentIntent.metadata,
      };
    } catch (error) {
      console.error('Failed to create payment intent', { productId, userId, error });
      return null;
    }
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
    try {
      const product = await this.getProduct(productId);
      if (!product) {
        throw new Error('Product not found');
      }

      // Verify payment intent if it's a paid product
      if (product.price > 0 && platform === 'stripe') {
        const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
        if (paymentIntent.status !== 'succeeded') {
          throw new Error(`Payment not completed: ${paymentIntent.status}`);
        }
      }

      const purchase: InAppPurchase = {
        id: this.generatePurchaseId(),
        appId: product.appId,
        userId,
        productId,
        type: product.type,
        status: 'completed',
        amount: product.price,
        currency: product.currency,
        platform,
        transactionId: paymentIntentId,
        purchasedAt: new Date(),
        expiresAt: this.calculateExpiration(product.type),
        metadata: {
          ...metadata,
          productName: product.name,
          productType: product.type,
        },
      };

      const validated = InAppPurchaseSchema.parse(purchase);

      // Store purchase
      await this.storePurchase(validated);

      // Log purchase
      await this.auditLogger.log('purchase_completed', {
        purchaseId: validated.id,
        productId,
        userId,
        appId: product.appId,
        amount: validated.amount,
        currency: validated.currency,
        platform,
      });

      console.log('Purchase completed', {
        purchaseId: validated.id,
        productId,
        userId,
        amount: validated.amount,
        currency: validated.currency,
      });

      return validated;
    } catch (error) {
      console.error('Failed to process purchase', { productId, userId, paymentIntentId, error });

      await this.auditLogger.log('purchase_failed', {
        productId,
        userId,
        paymentIntentId,
        error: error instanceof Error ? error.message : String(error),
      });

      return null;
    }
  }

  /**
   * Get purchases for a user
   */
  async getPurchasesForUser(userId: string, appId?: string): Promise<InAppPurchase[]> {
    try {
      const pattern = appId ? `purchase:${appId}:${userId}:*` : `purchase:*:${userId}:*`;

      const keys = await this.redis.keys(pattern);

      const purchases: InAppPurchase[] = [];

      for (const key of keys) {
        const purchaseData = await this.redis.get(key);
        if (purchaseData) {
          const purchase = JSON.parse(purchaseData);
          const parsed = InAppPurchaseSchema.parse({
            ...purchase,
            purchasedAt: new Date(purchase.purchasedAt),
            expiresAt: purchase.expiresAt ? new Date(purchase.expiresAt) : undefined,
          });
          purchases.push(parsed);
        }
      }

      return purchases.sort((a, b) => b.purchasedAt.getTime() - a.purchasedAt.getTime());
    } catch (error) {
      console.error('Failed to get purchases for user', { userId, appId, error });
      return [];
    }
  }

  /**
   * Get purchase statistics
   */
  async getPurchaseStats(appId?: string): Promise<{
    totalPurchases: number;
    totalRevenue: number;
    purchasesByStatus: Record<PurchaseStatus, number>;
    purchasesByType: Record<PurchaseType, number>;
    topProducts: Array<{ productId: string; purchases: number; revenue: number }>;
  }> {
    try {
      const pattern = appId ? `purchase:${appId}:*` : 'purchase:*';
      const keys = await this.redis.keys(pattern);

      const stats = {
        totalPurchases: keys.length,
        totalRevenue: 0,
        purchasesByStatus: {
          pending: 0,
          completed: 0,
          failed: 0,
          refunded: 0,
          cancelled: 0,
        } as Record<PurchaseStatus, number>,
        purchasesByType: {
          consumable: 0,
          non_consumable: 0,
          subscription: 0,
          upgrade: 0,
        } as Record<PurchaseType, number>,
        topProducts: [] as Array<{ productId: string; purchases: number; revenue: number }>,
      };

      const productStats: Record<string, { purchases: number; revenue: number }> = {};

      for (const key of keys) {
        const purchaseData = await this.redis.get(key);
        if (purchaseData) {
          const purchase = JSON.parse(purchaseData);

          // Count by status
          if (purchase.status in stats.purchasesByStatus) {
            stats.purchasesByStatus[purchase.status as PurchaseStatus]++;
          }

          // Count by type
          if (purchase.type in stats.purchasesByType) {
            stats.purchasesByType[purchase.type as PurchaseType]++;
          }

          // Calculate revenue
          if (purchase.status === 'completed') {
            stats.totalRevenue += purchase.amount || 0;

            // Track product stats
            const productId = purchase.productId;
            if (!productStats[productId]) {
              productStats[productId] = { purchases: 0, revenue: 0 };
            }
            productStats[productId].purchases++;
            productStats[productId].revenue += purchase.amount || 0;
          }
        }
      }

      // Convert product stats to array and sort by revenue
      stats.topProducts = Object.entries(productStats)
        .map(([productId, stats]) => ({
          productId,
          purchases: stats.purchases,
          revenue: stats.revenue,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      return stats;
    } catch (error) {
      console.error('Failed to get purchase stats', { appId, error });
      return {
        totalPurchases: 0,
        totalRevenue: 0,
        purchasesByStatus: {
          pending: 0,
          completed: 0,
          failed: 0,
          refunded: 0,
          cancelled: 0,
        },
        purchasesByType: {
          consumable: 0,
          non_consumable: 0,
          subscription: 0,
          upgrade: 0,
        },
        topProducts: [],
      };
    }
  }

  /**
   * Refund a purchase
   */
  async refundPurchase(purchaseId: string, reason?: string): Promise<boolean> {
    try {
      const purchase = await this.getPurchase(purchaseId);
      if (!purchase) {
        throw new Error('Purchase not found');
      }

      if (purchase.status !== 'completed') {
        throw new Error('Purchase is not completed');
      }

      // Process refund through Stripe if applicable
      if (purchase.platform === 'stripe' && purchase.transactionId) {
        await this.stripe.refunds.create({
          payment_intent: purchase.transactionId,
          metadata: {
            reason,
            purchaseId,
          },
        });
      }

      // Update purchase status
      await this.updatePurchaseStatus(purchaseId, 'refunded');

      await this.auditLogger.log('purchase_refunded', {
        purchaseId,
        reason,
        amount: purchase.amount,
        currency: purchase.currency,
      });

      console.log('Purchase refunded', {
        purchaseId,
        reason,
        amount: purchase.amount,
      });

      return true;
    } catch (error) {
      console.error('Failed to refund purchase', { purchaseId, error });
      return false;
    }
  }

  private generateProductId(): string {
    return `prod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generatePurchaseId(): string {
    return `purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private calculateExpiration(type: PurchaseType): Date | undefined {
    switch (type) {
      case 'subscription':
        // Subscriptions typically last 30 days
        return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      case 'consumable':
        // Consumables don't expire
        return undefined;
      case 'non_consumable':
        // Non-consumables don't expire
        return undefined;
      case 'upgrade':
        // Upgrades don't expire
        return undefined;
      default:
        return undefined;
    }
  }

  private async storeProduct(product: Product): Promise<void> {
    const key = `product:${product.appId}:${product.id}`;
    await this.redis.set(key, JSON.stringify(product));
  }

  private async storePurchase(purchase: InAppPurchase): Promise<void> {
    const key = `purchase:${purchase.appId}:${purchase.userId}:${purchase.id}`;
    await this.redis.set(key, JSON.stringify(purchase));
  }

  async getPurchase(purchaseId: string): Promise<InAppPurchase | null> {
    try {
      const pattern = `purchase:*:${purchaseId}`;
      const keys = await this.redis.keys(pattern);

      if (keys.length === 0) {
        return null;
      }

      const purchaseData = await this.redis.get(keys[0]);
      if (!purchaseData) {
        return null;
      }

      const purchase = JSON.parse(purchaseData);
      return InAppPurchaseSchema.parse({
        ...purchase,
        purchasedAt: new Date(purchase.purchasedAt),
        expiresAt: purchase.expiresAt ? new Date(purchase.expiresAt) : undefined,
      });
    } catch (error) {
      console.error('Failed to get purchase', { purchaseId, error });
      return null;
    }
  }

  private async updatePurchaseStatus(purchaseId: string, status: PurchaseStatus): Promise<void> {
    const purchase = await this.getPurchase(purchaseId);
    if (!purchase) {
      throw new Error('Purchase not found');
    }

    const updatedPurchase: InAppPurchase = {
      ...purchase,
      status,
    };

    const key = `purchase:${purchase.appId}:${purchase.userId}:${purchase.id}`;
    await this.redis.set(key, JSON.stringify(updatedPurchase));
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}
