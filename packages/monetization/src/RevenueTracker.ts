import { createClient } from 'redis';
import { AuditLogger } from '@aibos/audit-logger';
import {
  RevenueEvent,
  RevenueSummary,
  RevenueEventSchema,
  RevenueSummarySchema,
  MonetizationAnalytics,
  MonetizationAnalyticsSchema,
} from './types';

export class RevenueTracker {
  private redis: ReturnType<typeof createClient>;
  private auditLogger: AuditLogger;
  private retentionDays: number;
  private realTimeTracking: boolean;

  constructor(
    redisUrl: string,
    auditLogger: AuditLogger,
    retentionDays: number = 2555, // 7 years
    realTimeTracking: boolean = true
  ) {
    this.redis = createClient({ url: redisUrl });
    this.auditLogger = auditLogger;
    this.retentionDays = retentionDays;
    this.realTimeTracking = realTimeTracking;
    this.initializeRedis();
  }

  async initializeRedis(): Promise<void> {
    try {
      await this.redis.connect();
      console.log('RevenueTracker: Redis connected');
    } catch (error) {
      console.error('RevenueTracker: Failed to connect to Redis', { error });
      throw error;
    }
  }

  /**
   * Track a revenue event
   */
  async trackEvent(
    appId: string,
    userId: string,
    type: 'purchase' | 'subscription' | 'refund' | 'commission',
    amount: number,
    currency: string = 'USD',
    platform: 'stripe' | 'paypal' | 'apple' | 'google' = 'stripe',
    metadata?: Record<string, unknown>
  ): Promise<RevenueEvent> {
    const event: RevenueEvent = {
      id: this.generateEventId(),
      appId,
      userId,
      type,
      amount,
      currency,
      platform,
      timestamp: new Date(),
      metadata,
    };

    const validated = RevenueEventSchema.parse(event);

    // Store in Redis
    await this.storeEvent(validated);

    // Update real-time metrics if enabled
    if (this.realTimeTracking) {
      await this.updateRealTimeMetrics(validated);
    }

    // Log revenue event
    await this.auditLogger.log('revenue_event_tracked', {
      eventId: validated.id,
      appId,
      userId,
      type,
      amount,
      currency,
      platform,
    });

    console.log('Revenue event tracked', {
      eventId: validated.id,
      appId,
      type,
      amount,
      currency,
    });

    return validated;
  }

  /**
   * Get revenue summary for a period
   */
  async getRevenueSummary(
    appId: string,
    period: 'daily' | 'weekly' | 'monthly' | 'yearly',
    startDate: Date,
    endDate: Date
  ): Promise<RevenueSummary> {
    try {
      const events = await this.getEventsInPeriod(appId, startDate, endDate);

      const summary: RevenueSummary = {
        appId,
        period,
        startDate,
        endDate,
        totalRevenue: 0,
        currency: 'USD',
        purchaseCount: 0,
        refundCount: 0,
        netRevenue: 0,
        platformBreakdown: {},
        topProducts: [],
      };

      const productStats: Record<string, { revenue: number; count: number }> = {};

      for (const event of events) {
        // Calculate total revenue
        if (event.type === 'purchase' || event.type === 'subscription') {
          summary.totalRevenue += event.amount;
          summary.purchaseCount++;
        } else if (event.type === 'refund') {
          summary.refundCount++;
        }

        // Track platform breakdown
        if (!summary.platformBreakdown[event.platform]) {
          summary.platformBreakdown[event.platform] = 0;
        }
        summary.platformBreakdown[event.platform] += event.amount;

        // Track product stats
        const productId = event.metadata?.productId as string;
        if (productId && (event.type === 'purchase' || event.type === 'subscription')) {
          if (!productStats[productId]) {
            productStats[productId] = { revenue: 0, count: 0 };
          }
          productStats[productId].revenue += event.amount;
          productStats[productId].count++;
        }
      }

      // Calculate net revenue
      summary.netRevenue = summary.totalRevenue;

      // Convert product stats to array and sort by revenue
      summary.topProducts = Object.entries(productStats)
        .map(([productId, stats]) => ({
          productId,
          revenue: stats.revenue,
          count: stats.count,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      return RevenueSummarySchema.parse(summary);
    } catch (error) {
      console.error('Failed to get revenue summary', { appId, period, startDate, endDate, error });
      throw error;
    }
  }

  /**
   * Get revenue analytics
   */
  async getAnalytics(
    appId: string,
    period: 'daily' | 'weekly' | 'monthly' | 'yearly',
    date: Date
  ): Promise<MonetizationAnalytics> {
    try {
      // Calculate date range based on period
      const startDate = this.getPeriodStartDate(date, period);
      const endDate = this.getPeriodEndDate(date, period);

      const events = await this.getEventsInPeriod(appId, startDate, endDate);

      const analytics: MonetizationAnalytics = {
        appId,
        period,
        date,
        metrics: {
          totalRevenue: 0,
          activeSubscriptions: 0,
          newPurchases: 0,
          churnRate: 0,
          averageOrderValue: 0,
          conversionRate: 0,
          topProducts: [],
        },
      };

      const productStats: Record<string, { revenue: number; units: number }> = {};
      let totalPurchases = 0;
      let totalRevenue = 0;
      let subscriptions = 0;

      for (const event of events) {
        if (event.type === 'purchase' || event.type === 'subscription') {
          totalPurchases++;
          totalRevenue += event.amount;

          if (event.type === 'subscription') {
            subscriptions++;
          }

          // Track product stats
          const productId = event.metadata?.productId as string;
          if (productId) {
            if (!productStats[productId]) {
              productStats[productId] = { revenue: 0, units: 0 };
            }
            productStats[productId].revenue += event.amount;
            productStats[productId].units++;
          }
        }
      }

      analytics.metrics.totalRevenue = totalRevenue;
      analytics.metrics.activeSubscriptions = subscriptions;
      analytics.metrics.newPurchases = totalPurchases;
      analytics.metrics.averageOrderValue = totalPurchases > 0 ? totalRevenue / totalPurchases : 0;

      // Convert product stats to array and sort by revenue
      analytics.metrics.topProducts = Object.entries(productStats)
        .map(([productId, stats]) => ({
          productId,
          revenue: stats.revenue,
          units: stats.units,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      return MonetizationAnalyticsSchema.parse(analytics);
    } catch (error) {
      console.error('Failed to get analytics', { appId, period, date, error });
      throw error;
    }
  }

  /**
   * Get real-time revenue metrics
   */
  async getRealTimeMetrics(appId: string): Promise<{
    todayRevenue: number;
    todayTransactions: number;
    thisMonthRevenue: number;
    thisMonthTransactions: number;
    averageOrderValue: number;
    topPlatform: string;
  }> {
    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

      const [todayEvents, monthEvents] = await Promise.all([
        this.getEventsInPeriod(appId, startOfDay, today),
        this.getEventsInPeriod(appId, startOfMonth, today),
      ]);

      const todayRevenue = todayEvents
        .filter((e) => e.type === 'purchase' || e.type === 'subscription')
        .reduce((sum, e) => sum + e.amount, 0);

      const todayTransactions = todayEvents.filter(
        (e) => e.type === 'purchase' || e.type === 'subscription'
      ).length;

      const thisMonthRevenue = monthEvents
        .filter((e) => e.type === 'purchase' || e.type === 'subscription')
        .reduce((sum, e) => sum + e.amount, 0);

      const thisMonthTransactions = monthEvents.filter(
        (e) => e.type === 'purchase' || e.type === 'subscription'
      ).length;

      const averageOrderValue =
        thisMonthTransactions > 0 ? thisMonthRevenue / thisMonthTransactions : 0;

      // Find top platform
      const platformStats: Record<string, number> = {};
      monthEvents.forEach((event) => {
        if (!platformStats[event.platform]) {
          platformStats[event.platform] = 0;
        }
        platformStats[event.platform] += event.amount;
      });

      const topPlatform =
        Object.entries(platformStats).sort(([, a], [, b]) => b - a)[0]?.[0] || 'unknown';

      return {
        todayRevenue,
        todayTransactions,
        thisMonthRevenue,
        thisMonthTransactions,
        averageOrderValue,
        topPlatform,
      };
    } catch (error) {
      console.error('Failed to get real-time metrics', { appId, error });
      return {
        todayRevenue: 0,
        todayTransactions: 0,
        thisMonthRevenue: 0,
        thisMonthTransactions: 0,
        averageOrderValue: 0,
        topPlatform: 'unknown',
      };
    }
  }

  /**
   * Export revenue data
   */
  async exportData(
    appId: string,
    startDate: Date,
    endDate: Date,
    format: 'json' | 'csv' = 'json'
  ): Promise<string> {
    try {
      const events = await this.getEventsInPeriod(appId, startDate, endDate);

      if (format === 'csv') {
        const csvHeader = 'id,appId,userId,type,amount,currency,platform,timestamp\n';
        const csvRows = events
          .map(
            (event) =>
              `${event.id},${event.appId},${event.userId},${event.type},${event.amount},${event.currency},${event.platform},${event.timestamp.toISOString()}`
          )
          .join('\n');
        return csvHeader + csvRows;
      } else {
        return JSON.stringify(events, null, 2);
      }
    } catch (error) {
      console.error('Failed to export data', { appId, startDate, endDate, format, error });
      throw error;
    }
  }

  /**
   * Clean up old revenue data
   */
  async cleanup(): Promise<void> {
    try {
      const cutoffDate = new Date(Date.now() - this.retentionDays * 24 * 60 * 60 * 1000);
      const pattern = 'revenue_event:*';
      const keys = await this.redis.keys(pattern);

      let cleanedCount = 0;

      for (const key of keys) {
        const eventData = await this.redis.get(key);
        if (eventData) {
          const event = JSON.parse(eventData);
          const eventDate = new Date(event.timestamp);

          if (eventDate < cutoffDate) {
            await this.redis.del(key);
            cleanedCount++;
          }
        }
      }

      if (cleanedCount > 0) {
        console.log('Revenue data cleanup completed', { cleanedCount });
      }
    } catch (error) {
      console.error('Revenue data cleanup failed', { error });
    }
  }

  private generateEventId(): string {
    return `rev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async storeEvent(event: RevenueEvent): Promise<void> {
    const key = `revenue_event:${event.appId}:${event.id}`;
    const eventData = JSON.stringify(event);

    // Store with retention period
    await this.redis.setEx(key, this.retentionDays * 24 * 60 * 60, eventData);
  }

  private async updateRealTimeMetrics(event: RevenueEvent): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const key = `realtime_metrics:${event.appId}:${today}`;

    try {
      const existing = await this.redis.get(key);
      const metrics = existing
        ? JSON.parse(existing)
        : {
            revenue: 0,
            transactions: 0,
            platforms: {},
          };

      if (event.type === 'purchase' || event.type === 'subscription') {
        metrics.revenue += event.amount;
        metrics.transactions++;
      }

      if (!metrics.platforms[event.platform]) {
        metrics.platforms[event.platform] = 0;
      }
      metrics.platforms[event.platform] += event.amount;

      await this.redis.setEx(key, 24 * 60 * 60, JSON.stringify(metrics)); // 24 hours TTL
    } catch (error) {
      console.error('Failed to update real-time metrics', { error });
    }
  }

  private async getEventsInPeriod(
    appId: string,
    startDate: Date,
    endDate: Date
  ): Promise<RevenueEvent[]> {
    try {
      const pattern = `revenue_event:${appId}:*`;
      const keys = await this.redis.keys(pattern);

      const events: RevenueEvent[] = [];

      for (const key of keys) {
        const eventData = await this.redis.get(key);
        if (eventData) {
          const event = JSON.parse(eventData);
          const eventDate = new Date(event.timestamp);

          if (eventDate >= startDate && eventDate <= endDate) {
            const parsed = RevenueEventSchema.parse({
              ...event,
              timestamp: eventDate,
            });
            events.push(parsed);
          }
        }
      }

      return events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('Failed to get events in period', { appId, startDate, endDate, error });
      return [];
    }
  }

  private getPeriodStartDate(date: Date, period: 'daily' | 'weekly' | 'monthly' | 'yearly'): Date {
    switch (period) {
      case 'daily':
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
      case 'weekly':
        const dayOfWeek = date.getDay();
        const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        return new Date(date.getTime() - daysToSubtract * 24 * 60 * 60 * 1000);
      case 'monthly':
        return new Date(date.getFullYear(), date.getMonth(), 1);
      case 'yearly':
        return new Date(date.getFullYear(), 0, 1);
      default:
        return date;
    }
  }

  private getPeriodEndDate(date: Date, period: 'daily' | 'weekly' | 'monthly' | 'yearly'): Date {
    switch (period) {
      case 'daily':
        return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
      case 'weekly':
        const dayOfWeek = date.getDay();
        const daysToAdd = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
        return new Date(date.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
      case 'monthly':
        return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
      case 'yearly':
        return new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
      default:
        return date;
    }
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}
