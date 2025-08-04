// Manifest.types.ts - Type definitions for manifest system

export interface Manifest {
  id: string;
  version: string;
  type: 'module' | 'plugin' | 'service' | 'component';
  enabled: boolean;
  permissions: Record<string, string[]>;
  config?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface User {
  id: string;
  role: string;
  permissions: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface HealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  modules: Array<{
    id: string;
    status: 'healthy' | 'degraded' | 'unhealthy';
    loaded: boolean;
    errors: string[];
  }>;
  cache: {
    status: 'healthy' | 'degraded' | 'unhealthy';
    hitRate: number;
    size: number;
    maxSize: number;
  };
  performance: {
    loadTime: number;
    permissionCheckTime: number;
    cacheHitRate: number;
    memoryUsage: number;
  };
  errors: string[];
}

export interface Metrics {
  totalPermissionChecks: number;
  avgPermissionCheckTime: number;
  totalManifestsLoaded: number;
  cacheHitRate: number;
  memoryUsage: number;
  uptime: number;
}

export interface PerformanceStats {
  loadTime: number;
  permissionCheckTime: number;
  cacheHitRate: number;
  memoryUsage: number;
}

export interface ManifestEvent {
  type: 'loaded' | 'error' | 'updated' | 'deleted';
  manifestId: string;
  timestamp: number;
  data: unknown;
}

export type EventCallback = (event: ManifestEvent) => void;
