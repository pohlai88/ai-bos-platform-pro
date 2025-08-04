import { QuotaLimits, QuotaExceededError } from './types';
import { UsageTracker } from './UsageTracker';
import { AuditLogger } from '@aibos/audit-logger';

export class AppQuotaPolicy {
  private appId: string;
  private quotas: QuotaLimits;
  private currentUsage: UsageTracker;
  private auditLogger: AuditLogger;

  constructor(appId: string, quotas: QuotaLimits) {
    this.appId = appId;
    this.quotas = quotas;
    this.currentUsage = new UsageTracker(appId);
    this.auditLogger = new AuditLogger(appId, 'system');
  }

  async checkLimit(operation: string): Promise<boolean> {
    const quotaField = this.mapOperationToQuotaField(operation);
    if (!quotaField) {
      await this.auditLogger.log('quota_check', {
        operation,
        result: 'unknown_operation',
        message: `Unknown operation: ${operation}`,
      });
      return false;
    }

    const current = await this.currentUsage.getCurrent();
    const limit = this.quotas[quotaField];

    if (limit === undefined) {
      await this.auditLogger.log('quota_check', {
        operation,
        result: 'no_limit_defined',
        message: `No limit defined for: ${quotaField}`,
      });
      return false;
    }

    const currentValue = current[quotaField as keyof typeof current] as number;
    const limitValue = typeof limit === 'string' ? parseInt(limit) : limit;

    if (currentValue >= limitValue) {
      await this.triggerQuotaAlert(operation, currentValue, limitValue);
      return false;
    }

    // Increment usage
    const usageField = this.mapQuotaFieldToUsageField(quotaField);
    if (usageField) {
      await this.currentUsage.increment(usageField);
    }

    await this.auditLogger.log('quota_check', {
      operation,
      result: 'allowed',
      current: currentValue + 1,
      limit: limitValue,
    });

    return true;
  }

  async checkMemoryLimit(memoryUsage: number): Promise<boolean> {
    const memoryLimit = parseInt(this.quotas.maxMemory.replace('MB', ''));
    const current = await this.currentUsage.getCurrent();

    if (current.memory + memoryUsage > memoryLimit) {
      await this.triggerQuotaAlert('memory', current.memory + memoryUsage, memoryLimit);
      return false;
    }

    await this.currentUsage.setUsage({ memory: current.memory + memoryUsage });
    return true;
  }

  async checkCpuLimit(cpuUsage: number): Promise<boolean> {
    const cpuLimit = parseInt(this.quotas.maxCpu.replace('%', ''));
    const current = await this.currentUsage.getCurrent();

    if (current.cpu + cpuUsage > cpuLimit) {
      await this.triggerQuotaAlert('cpu', current.cpu + cpuUsage, cpuLimit);
      return false;
    }

    await this.currentUsage.setUsage({ cpu: current.cpu + cpuUsage });
    return true;
  }

  async checkStorageLimit(storageUsage: number): Promise<boolean> {
    const storageLimit = parseInt(this.quotas.maxStorage.replace('MB', ''));
    const current = await this.currentUsage.getCurrent();

    if (current.storage + storageUsage > storageLimit) {
      await this.triggerQuotaAlert('storage', current.storage + storageUsage, storageLimit);
      return false;
    }

    await this.currentUsage.setUsage({ storage: current.storage + storageUsage });
    return true;
  }

  async resetQuotas(): Promise<void> {
    await this.currentUsage.reset();
    await this.auditLogger.log('quota_reset', {
      appId: this.appId,
      message: 'Quotas reset to default values',
    });
  }

  async getUsageReport(): Promise<{
    current: any;
    limits: QuotaLimits;
    percentages: Record<string, number>;
  }> {
    const current = await this.currentUsage.getCurrent();
    const percentages = {
      apiCalls: await this.currentUsage.getUsagePercentage('apiCalls', this.quotas.maxApiCalls),
      memory: await this.currentUsage.getUsagePercentage(
        'memory',
        parseInt(this.quotas.maxMemory.replace('MB', ''))
      ),
      storage: await this.currentUsage.getUsagePercentage(
        'storage',
        parseInt(this.quotas.maxStorage.replace('MB', ''))
      ),
      cpu: await this.currentUsage.getUsagePercentage(
        'cpu',
        parseInt(this.quotas.maxCpu.replace('%', ''))
      ),
    };

    return {
      current,
      limits: this.quotas,
      percentages,
    };
  }

  private mapOperationToQuotaField(operation: string): keyof QuotaLimits | null {
    const mapping: Record<string, keyof QuotaLimits> = {
      api_calls: 'maxApiCalls',
      memory: 'maxMemory',
      storage: 'maxStorage',
      cpu: 'maxCpu',
    };
    return mapping[operation] || null;
  }

  private mapQuotaFieldToUsageField(
    quotaField: keyof QuotaLimits
  ): 'apiCalls' | 'memory' | 'storage' | 'cpu' | null {
    const mapping: Record<string, 'apiCalls' | 'memory' | 'storage' | 'cpu'> = {
      maxApiCalls: 'apiCalls',
      maxMemory: 'memory',
      maxStorage: 'storage',
      maxCpu: 'cpu',
    };
    return mapping[quotaField] || null;
  }

  private async triggerQuotaAlert(
    operation: string,
    current: number,
    limit: number
  ): Promise<void> {
    await this.auditLogger.log('quota_violation', {
      appId: this.appId,
      operation,
      current,
      limit,
      timestamp: new Date(),
      percentage: Math.round((current / limit) * 100),
    });
    throw new QuotaExceededError(operation);
  }

  async disconnect(): Promise<void> {
    await this.currentUsage.disconnect();
  }
}
