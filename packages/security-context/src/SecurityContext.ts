import {
  PerformanceMetric,
  Permission,
  QuotaLimits,
  QuotaExceededError,
  PermissionDeniedError,
  SecurityViolationError,
} from './types';
import { AppQuotaPolicy } from './AppQuotaPolicy';
import { AuditLogger } from '@aibos/audit-logger';
// Logger removed - using console instead

export class SecurityContext {
  private appId: string;
  private tenantId: string;
  private quotas: AppQuotaPolicy;
  private auditLogger: AuditLogger;
  // Logger removed - using console instead
  private permissions: Map<string, Set<string>> = new Map();
  private isActive: boolean = true;

  constructor(appId: string, tenantId: string, quotaLimits: QuotaLimits) {
    this.appId = appId;
    this.tenantId = tenantId;
    this.quotas = new AppQuotaPolicy(appId, quotaLimits);
    this.auditLogger = new AuditLogger(appId, tenantId);
    // Logger initialization removed
  }

  async checkPermission(resource: string, action: string): Promise<boolean> {
    if (!this.isActive) {
      throw new SecurityViolationError('SecurityContext is not active');
    }

    const hasPermission = await this.validatePermission(resource, action);

    await this.auditLogger.log('permission_check', {
      resource,
      action,
      granted: hasPermission,
      timestamp: new Date(),
    });

    if (!hasPermission) {
      throw new PermissionDeniedError(resource, action);
    }

    return true;
  }

  async enforceQuota(operation: string): Promise<boolean> {
    if (!this.isActive) {
      throw new SecurityViolationError('SecurityContext is not active');
    }

    const allowed = await this.quotas.checkLimit(operation);

    if (!allowed) {
      await this.auditLogger.log('quota_exceeded', {
        operation,
        timestamp: new Date(),
      });
      throw new QuotaExceededError(operation);
    }

    return true;
  }

  async monitorPerformance(metric: PerformanceMetric): Promise<void> {
    if (!this.isActive) {
      return; // Don't monitor if context is inactive
    }

    await this.auditLogger.log('performance', {
      ...metric,
      timestamp: new Date(),
    });

    // Check for high resource usage
    if (metric.cpu > 80 || metric.memory > 512) {
      await this.triggerAlert('high_resource_usage', metric);
    }

    // Update quota usage
    await this.quotas.checkCpuLimit(metric.cpu);
    await this.quotas.checkMemoryLimit(metric.memory);
  }

  async setPermissions(permissions: Permission[]): Promise<void> {
    this.permissions.clear();

    for (const permission of permissions) {
      if (!this.permissions.has(permission.resource)) {
        this.permissions.set(permission.resource, new Set());
      }
      this.permissions.get(permission.resource)!.add(permission.action);
    }

    await this.auditLogger.log('permissions_updated', {
      permissions: permissions.map((p) => `${p.resource}:${p.action}`),
      timestamp: new Date(),
    });
  }

  async validateApiCall(endpoint: string, method: string): Promise<boolean> {
    // Check if API call is within quota
    await this.enforceQuota('api_calls');

    // Check if endpoint is allowed for this app
    const hasPermission = await this.checkPermission('api', `${method}:${endpoint}`);

    await this.auditLogger.log('api_call', {
      endpoint,
      method,
      timestamp: new Date(),
    });

    return hasPermission;
  }

  async validateFileAccess(
    filePath: string,
    operation: 'read' | 'write' | 'delete'
  ): Promise<boolean> {
    // Check file size limits for write operations
    if (operation === 'write') {
      await this.enforceQuota('file_size');
    }

    // Check storage quota
    await this.enforceQuota('storage');

    // Check file system permissions
    const hasPermission = await this.checkPermission('file-system', operation);

    await this.auditLogger.log('file_access', {
      filePath,
      operation,
      timestamp: new Date(),
    });

    return hasPermission;
  }

  async validateDatabaseAccess(
    table: string,
    operation: 'select' | 'insert' | 'update' | 'delete'
  ): Promise<boolean> {
    // Check database permissions
    const hasPermission = await this.checkPermission('database', `${operation}:${table}`);

    await this.auditLogger.log('database_access', {
      table,
      operation,
      timestamp: new Date(),
    });

    return hasPermission;
  }

  async getSecurityReport(): Promise<{
    appId: string;
    tenantId: string;
    isActive: boolean;
    permissions: string[];
    quotaReport: any;
    recentViolations: any[];
  }> {
    const quotaReport = await this.quotas.getUsageReport();
    const recentViolations = await this.auditLogger.getRecentLogs(
      ['quota_violation', 'permission_denied'],
      10
    );

    return {
      appId: this.appId,
      tenantId: this.tenantId,
      isActive: this.isActive,
      permissions: Array.from(this.permissions.entries())
        .map(([resource, actions]) => Array.from(actions).map((action) => `${resource}:${action}`))
        .flat(),
      quotaReport,
      recentViolations,
    };
  }

  async suspend(): Promise<void> {
    this.isActive = false;
    await this.auditLogger.log('context_suspended', {
      timestamp: new Date(),
    });
    console.log('SecurityContext suspended');
  }

  async resume(): Promise<void> {
    this.isActive = true;
    await this.auditLogger.log('context_resumed', {
      timestamp: new Date(),
    });
    console.log('SecurityContext resumed');
  }

  async destroy(): Promise<void> {
    this.isActive = false;
    await this.quotas.disconnect();
    await this.auditLogger.log('context_destroyed', {
      timestamp: new Date(),
    });
    console.log('SecurityContext destroyed');
  }

  private async validatePermission(resource: string, action: string): Promise<boolean> {
    const resourcePermissions = this.permissions.get(resource);
    if (!resourcePermissions) {
      return false;
    }

    // Check exact permission
    if (resourcePermissions.has(action)) {
      return true;
    }

    // Check wildcard permission
    if (resourcePermissions.has('*')) {
      return true;
    }

    return false;
  }

  private async triggerAlert(type: string, data: any): Promise<void> {
    await this.auditLogger.log('security_alert', {
      type,
      data,
      timestamp: new Date(),
    });

    console.warn(`Security alert: ${type}`, data);

    // TODO: Implement alert notification system
    // await this.notificationService.sendAlert(type, data);
  }
}
