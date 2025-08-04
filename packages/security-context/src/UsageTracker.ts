import { UsageTracker as UsageTrackerType, UsageTrackerSchema } from './types';
import { createClient } from 'redis';

export class UsageTracker {
  private appId: string;
  private redis: ReturnType<typeof createClient>;
  private readonly USAGE_KEY_PREFIX = 'usage:';
  private readonly RESET_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours

  constructor(appId: string) {
    this.appId = appId;
    this.redis = createClient({
      url: process.env['REDIS_URL'] || 'redis://localhost:6379',
    });
    this.redis.connect().catch(console.error);
  }

  async getCurrent(): Promise<UsageTrackerType> {
    const key = `${this.USAGE_KEY_PREFIX}${this.appId}`;
    const data = await this.redis.get(key);

    if (!data) {
      return this.getDefaultUsage();
    }

    const parsed = JSON.parse(data);
    return UsageTrackerSchema.parse(parsed);
  }

  async increment(operation: keyof Omit<UsageTrackerType, 'lastReset'>): Promise<void> {
    const current = await this.getCurrent();
    const key = `${this.USAGE_KEY_PREFIX}${this.appId}`;

    // Check if we need to reset (24-hour cycle)
    const now = new Date();
    const timeSinceReset = now.getTime() - current.lastReset.getTime();

    if (timeSinceReset >= this.RESET_INTERVAL) {
      await this.reset();
      return;
    }

    // Increment the specific operation
    const updated: UsageTrackerType = {
      ...current,
      [operation]: (current[operation] as number) + 1,
    };

    await this.redis.set(key, JSON.stringify(updated));
  }

  async reset(): Promise<void> {
    const key = `${this.USAGE_KEY_PREFIX}${this.appId}`;
    const defaultUsage = this.getDefaultUsage();
    await this.redis.set(key, JSON.stringify(defaultUsage));
  }

  async setUsage(usage: Partial<UsageTrackerType>): Promise<void> {
    const current = await this.getCurrent();
    const key = `${this.USAGE_KEY_PREFIX}${this.appId}`;

    const updated: UsageTrackerType = {
      ...current,
      ...usage,
    };

    await this.redis.set(key, JSON.stringify(updated));
  }

  async getUsagePercentage(
    operation: keyof Omit<UsageTrackerType, 'lastReset'>,
    limit: number
  ): Promise<number> {
    const current = await this.getCurrent();
    const value = current[operation] as number;
    return Math.min((value / limit) * 100, 100);
  }

  private getDefaultUsage(): UsageTrackerType {
    return {
      apiCalls: 0,
      memory: 0,
      storage: 0,
      cpu: 0,
      lastReset: new Date(),
    };
  }

  async disconnect(): Promise<void> {
    await this.redis.quit();
  }
}
