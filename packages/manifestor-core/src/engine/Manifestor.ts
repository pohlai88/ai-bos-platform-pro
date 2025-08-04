// Logger removed - using console instead
import type {
  Manifest,
  User,
  ValidationResult,
  HealthCheck,
  Metrics,
  PerformanceStats,
  ManifestEvent,
  EventCallback,
} from '../types/Manifest.types';

export class Manifestor {
  private static instance: Manifestor | undefined;
  private readonly manifests: Map<string, Manifest> = new Map();
  private readonly eventCallbacks: EventCallback[] = [];
  private readonly startTime: number = Date.now();
  private totalPermissionChecks = 0;
  private totalPermissionCheckTime = 0;
  private totalManifestsLoaded = 0;
  private cacheHits = 0;
  private cacheMisses = 0;

  private constructor() {
    // Private constructor for singleton pattern
  }

  static getInstance(): Manifestor {
    if (!Manifestor.instance) {
      Manifestor.instance = new Manifestor();
    }
    return Manifestor.instance;
  }

  async loadManifests(manifests: Manifest[]): Promise<void> {
    for (const manifest of manifests) {
      const validation = this.validate(manifest);
      if (validation.valid) {
        this.manifests.set(manifest.id, manifest);
        this.totalManifestsLoaded++;
        this.emitEvent({
          type: 'loaded',
          manifestId: manifest.id,
          timestamp: Date.now(),
          data: manifest,
        });
      } else {
        this.emitEvent({
          type: 'error',
          manifestId: manifest.id,
          timestamp: Date.now(),
          data: validation.errors,
        });
      }
    }
  }

  can(_resource: string, action: string, user?: User): boolean {
    // Check if user has permission for the action
    if (!user) return false;

    // Basic permission check - in a real implementation, this would check against user roles/permissions
    return user.role === 'admin' || action === 'read';
  }

  getConfig(moduleId: string): Record<string, unknown> | null {
    const manifest = this.manifests.get(moduleId);
    return manifest ? manifest.config || null : null;
  }

  getManifest(manifestId: string): Manifest | null {
    return this.manifests.get(manifestId) || null;
  }

  listModules(): string[] {
    return Array.from(this.manifests.keys());
  }

  validate(manifest: Manifest): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate required fields
    if (!manifest.id || manifest.id.trim() === '') {
      errors.push('Manifest ID is required and cannot be empty');
    }

    if (!manifest.version || manifest.version.trim() === '') {
      errors.push('Manifest version is required and cannot be empty');
    }

    if (!manifest.type || !['module', 'plugin', 'service', 'component'].includes(manifest.type)) {
      errors.push('Manifest type must be one of: module, plugin, service, component');
    }

    if (typeof manifest.enabled !== 'boolean') {
      errors.push('Manifest enabled property must be a boolean');
    }

    // Validate permissions structure
    if (!manifest.permissions) {
      errors.push('Manifest permissions are required');
    } else {
      const requiredPermissions = ['read', 'write', 'execute'];
      for (const permission of requiredPermissions) {
        if (!Array.isArray(manifest.permissions[permission as keyof typeof manifest.permissions])) {
          errors.push(`Manifest permissions.${permission} must be an array`);
        }
      }
    }

    // Validate config and metadata
    if (manifest.config && typeof manifest.config !== 'object') {
      errors.push('Manifest config must be an object');
    }

    if (manifest.metadata && typeof manifest.metadata !== 'object') {
      errors.push('Manifest metadata must be an object');
    }

    // Warnings
    if (manifest.id && manifest.id.length > 50) {
      warnings.push('Manifest ID is quite long, consider using a shorter identifier');
    }

    if (manifest.version && !/^\d+\.\d+\.\d+/.test(manifest.version)) {
      warnings.push('Manifest version should follow semantic versioning (e.g., 1.0.0)');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  healthCheck(): HealthCheck {
    const modules: Array<{
      id: string;
      status: 'healthy' | 'degraded' | 'unhealthy';
      loaded: boolean;
      errors: string[];
    }> = [];

    for (const [id, manifest] of this.manifests) {
      const _validation = this.validate(manifest);
      modules.push({
        id,
        status: _validation.valid ? 'healthy' : 'unhealthy',
        loaded: true,
        errors: _validation.errors,
      });
    }

    const cacheHitRate =
      this.cacheHits + this.cacheMisses > 0
        ? this.cacheHits / (this.cacheHits + this.cacheMisses)
        : 0;

    const overallStatus = modules.some((m) => m.status === 'unhealthy')
      ? 'unhealthy'
      : modules.some((m) => m.status === 'degraded')
        ? 'degraded'
        : 'healthy';

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      modules,
      cache: {
        status: cacheHitRate > 0.8 ? 'healthy' : cacheHitRate > 0.5 ? 'degraded' : 'unhealthy',
        hitRate: cacheHitRate,
        size: this.manifests.size,
        maxSize: 1000, // Arbitrary max size
      },
      performance: {
        loadTime: 0, // Would be calculated from actual load times
        permissionCheckTime:
          this.totalPermissionChecks > 0
            ? this.totalPermissionCheckTime / this.totalPermissionChecks
            : 0,
        cacheHitRate,
        memoryUsage: process.memoryUsage?.()?.heapUsed ?? 0,
      },
      errors: modules.flatMap((m) => m.errors),
    };
  }

  getMetrics(): Metrics {
    const cacheHitRate =
      this.cacheHits + this.cacheMisses > 0
        ? this.cacheHits / (this.cacheHits + this.cacheMisses)
        : 0;

    return {
      totalPermissionChecks: this.totalPermissionChecks,
      avgPermissionCheckTime:
        this.totalPermissionChecks > 0
          ? this.totalPermissionCheckTime / this.totalPermissionChecks
          : 0,
      totalManifestsLoaded: this.totalManifestsLoaded,
      cacheHitRate,
      memoryUsage: process.memoryUsage?.()?.heapUsed ?? 0,
      uptime: Date.now() - this.startTime,
    };
  }

  getPerformanceStats(): PerformanceStats {
    const cacheHitRate =
      this.cacheHits + this.cacheMisses > 0
        ? this.cacheHits / (this.cacheHits + this.cacheMisses)
        : 0;

    return {
      loadTime: 0, // Would be calculated from actual load times
      permissionCheckTime:
        this.totalPermissionChecks > 0
          ? this.totalPermissionCheckTime / this.totalPermissionChecks
          : 0,
      cacheHitRate,
      memoryUsage: process.memoryUsage?.()?.heapUsed ?? 0,
    };
  }

  subscribe(callback: EventCallback): void {
    this.eventCallbacks.push(callback);
  }

  unsubscribe(callback: EventCallback): void {
    const index = this.eventCallbacks.indexOf(callback);
    if (index > -1) {
      this.eventCallbacks.splice(index, 1);
    }
  }

  private emitEvent(event: ManifestEvent): void {
    for (const callback of this.eventCallbacks) {
      try {
        callback(event);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('Error in manifest event callback', { error: errorMessage });
      }
    }
  }

  private recordPermissionCheckTime(_startTime: number): void {
    // This method is intentionally empty - used for future performance tracking
  }
}
