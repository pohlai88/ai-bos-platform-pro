import { z } from 'zod';

// License Types
export const LicenseTypeSchema = z.enum(['free', 'basic', 'pro', 'enterprise', 'custom']);

export const LicenseStatusSchema = z.enum(['active', 'expired', 'suspended', 'revoked', 'pending']);

export const LicenseSchema = z.object({
  id: z.string(),
  appId: z.string(),
  userId: z.string(),
  type: LicenseTypeSchema,
  status: LicenseStatusSchema,
  issuedAt: z.date(),
  expiresAt: z.date().optional(),
  features: z.array(z.string()),
  maxUsers: z.number().positive().optional(),
  maxStorage: z.number().positive().optional(),
  maxApiCalls: z.number().positive().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type LicenseType = z.infer<typeof LicenseTypeSchema>;
export type LicenseStatus = z.infer<typeof LicenseStatusSchema>;
export type License = z.infer<typeof LicenseSchema>;

// In-App Purchase Types
export const PurchaseTypeSchema = z.enum([
  'consumable',
  'non_consumable',
  'subscription',
  'upgrade',
]);

export const PurchaseStatusSchema = z.enum([
  'pending',
  'completed',
  'failed',
  'refunded',
  'cancelled',
]);

export const InAppPurchaseSchema = z.object({
  id: z.string(),
  appId: z.string(),
  userId: z.string(),
  productId: z.string(),
  type: PurchaseTypeSchema,
  status: PurchaseStatusSchema,
  amount: z.number().positive(),
  currency: z.string().length(3),
  platform: z.enum(['stripe', 'paypal', 'apple', 'google']),
  transactionId: z.string().optional(),
  purchasedAt: z.date(),
  expiresAt: z.date().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const ProductSchema = z.object({
  id: z.string(),
  appId: z.string(),
  name: z.string(),
  description: z.string(),
  type: PurchaseTypeSchema,
  price: z.number().positive(),
  currency: z.string().length(3),
  features: z.array(z.string()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type PurchaseType = z.infer<typeof PurchaseTypeSchema>;
export type PurchaseStatus = z.infer<typeof PurchaseStatusSchema>;
export type InAppPurchase = z.infer<typeof InAppPurchaseSchema>;
export type Product = z.infer<typeof ProductSchema>;

// Revenue Tracking Types
export const RevenueEventSchema = z.object({
  id: z.string(),
  appId: z.string(),
  userId: z.string(),
  type: z.enum(['purchase', 'subscription', 'refund', 'commission']),
  amount: z.number(),
  currency: z.string().length(3),
  platform: z.enum(['stripe', 'paypal', 'apple', 'google']),
  timestamp: z.date(),
  metadata: z.record(z.unknown()).optional(),
});

export const RevenueSummarySchema = z.object({
  appId: z.string(),
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  startDate: z.date(),
  endDate: z.date(),
  totalRevenue: z.number(),
  currency: z.string().length(3),
  purchaseCount: z.number(),
  refundCount: z.number(),
  netRevenue: z.number(),
  platformBreakdown: z.record(z.number()),
  topProducts: z.array(
    z.object({
      productId: z.string(),
      revenue: z.number(),
      count: z.number(),
    })
  ),
});

export type RevenueEvent = z.infer<typeof RevenueEventSchema>;
export type RevenueSummary = z.infer<typeof RevenueSummarySchema>;

// Payment Provider Types
export const PaymentProviderConfigSchema = z.object({
  type: z.enum(['stripe', 'paypal', 'apple', 'google']),
  apiKey: z.string(),
  webhookSecret: z.string().optional(),
  environment: z.enum(['sandbox', 'production']),
  metadata: z.record(z.unknown()).optional(),
});

export const PaymentIntentSchema = z.object({
  id: z.string(),
  amount: z.number().positive(),
  currency: z.string().length(3),
  status: z.enum(['pending', 'succeeded', 'failed', 'cancelled']),
  clientSecret: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type PaymentProviderConfig = z.infer<typeof PaymentProviderConfigSchema>;
export type PaymentIntent = z.infer<typeof PaymentIntentSchema>;

// Monetization Configuration
export const MonetizationConfigSchema = z.object({
  licenseVerification: z.object({
    enabled: z.boolean().default(true),
    checkInterval: z.number().positive().default(3600000), // 1 hour
    gracePeriod: z.number().positive().default(86400000), // 24 hours
  }),
  inAppPurchases: z.object({
    enabled: z.boolean().default(true),
    platforms: z.array(z.enum(['stripe', 'paypal', 'apple', 'google'])),
    commission: z.number().min(0).max(1).default(0.1), // 10%
  }),
  revenueTracking: z.object({
    enabled: z.boolean().default(true),
    retentionDays: z.number().positive().default(2555), // 7 years
    realTimeTracking: z.boolean().default(true),
  }),
  notifications: z.object({
    enabled: z.boolean().default(true),
    lowBalanceThreshold: z.number().positive().default(10),
    paymentFailureAlerts: z.boolean().default(true),
  }),
});

export type MonetizationConfig = z.infer<typeof MonetizationConfigSchema>;

// Subscription Types
export const SubscriptionPlanSchema = z.object({
  id: z.string(),
  appId: z.string(),
  name: z.string(),
  description: z.string(),
  price: z.number().positive(),
  currency: z.string().length(3),
  interval: z.enum(['monthly', 'yearly']),
  features: z.array(z.string()),
  maxUsers: z.number().positive().optional(),
  maxStorage: z.number().positive().optional(),
  maxApiCalls: z.number().positive().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const SubscriptionSchema = z.object({
  id: z.string(),
  appId: z.string(),
  userId: z.string(),
  planId: z.string(),
  status: z.enum(['active', 'cancelled', 'past_due', 'unpaid']),
  currentPeriodStart: z.date(),
  currentPeriodEnd: z.date(),
  cancelAtPeriodEnd: z.boolean().default(false),
  metadata: z.record(z.unknown()).optional(),
});

export type SubscriptionPlan = z.infer<typeof SubscriptionPlanSchema>;
export type Subscription = z.infer<typeof SubscriptionSchema>;

// Analytics Types
export const MonetizationAnalyticsSchema = z.object({
  appId: z.string(),
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  date: z.date(),
  metrics: z.object({
    totalRevenue: z.number(),
    activeSubscriptions: z.number(),
    newPurchases: z.number(),
    churnRate: z.number(),
    averageOrderValue: z.number(),
    conversionRate: z.number(),
    topProducts: z.array(
      z.object({
        productId: z.string(),
        revenue: z.number(),
        units: z.number(),
      })
    ),
  }),
});

export type MonetizationAnalytics = z.infer<typeof MonetizationAnalyticsSchema>;
