import semver from 'semver';
import {
  AppManifest,
  ValidationResult,
  MigrationPath,
  VersionCheckerConfig,
  AppManifestSchema,
  ValidationResultSchema,
  VersionCheckerConfigSchema,
} from './types';

export class VersionChecker {
  private platformVersion: string;
  private supportedApiVersions: string[];
  private deprecatedVersions: string[];
  private migrationEnabled: boolean;
  private autoMigration: boolean;
  private strictMode: boolean;

  constructor(config: VersionCheckerConfig) {
    const validatedConfig = VersionCheckerConfigSchema.parse(config);
    this.platformVersion = validatedConfig.platformVersion;
    this.supportedApiVersions = validatedConfig.supportedApiVersions;
    this.deprecatedVersions = validatedConfig.deprecatedVersions;
    this.migrationEnabled = validatedConfig.migrationEnabled;
    this.autoMigration = validatedConfig.autoMigration;
    this.strictMode = validatedConfig.strictMode;
  }

  async validateCompatibility(manifest: AppManifest): Promise<ValidationResult> {
    // Validate manifest schema
    const validatedManifest = AppManifestSchema.parse(manifest);

    const checks = [
      this.checkApiVersion(validatedManifest.apiVersion),
      this.checkPlatformVersion(validatedManifest.minPlatformVersion),
      this.checkDependencies(validatedManifest.dependencies),
      this.checkPermissions(validatedManifest.permissions),
    ];

    const results = await Promise.all(checks);
    const errors: string[] = [];
    const warnings: string[] = [];
    const compatibility = {
      apiVersion: true,
      platformVersion: true,
      dependencies: true,
      permissions: true,
    };

    // Process results
    for (const result of results) {
      if (!result.valid && result.error) {
        errors.push(result.error);
        if (result.field) {
          compatibility[result.field as keyof typeof compatibility] = false;
        }
      }
      if (result.warning) {
        warnings.push(result.warning);
      }
    }

    const isValid = errors.length === 0 || !this.strictMode;

    // Generate migration path if needed
    let migrationPath: string[] | undefined;
    if (!isValid && this.migrationEnabled) {
      migrationPath = await this.generateMigrationPath(validatedManifest);
    }

    const validationResult: ValidationResult = {
      valid: isValid,
      errors,
      warnings,
      compatibility,
      migrationPath,
    };

    return ValidationResultSchema.parse(validationResult);
  }

  async checkApiVersion(apiVersion: string): Promise<{
    valid: boolean;
    error?: string;
    warning?: string;
    field?: string;
  }> {
    if (!this.supportedApiVersions.includes(apiVersion)) {
      return {
        valid: false,
        error: `API version ${apiVersion} is not supported. Supported versions: ${this.supportedApiVersions.join(', ')}`,
        field: 'apiVersion',
      };
    }

    if (this.deprecatedVersions.includes(apiVersion)) {
      return {
        valid: true,
        warning: `API version ${apiVersion} is deprecated and will be removed in a future release.`,
        field: 'apiVersion',
      };
    }

    return { valid: true };
  }

  async checkPlatformVersion(minPlatformVersion: string): Promise<{
    valid: boolean;
    error?: string;
    warning?: string;
    field?: string;
  }> {
    if (!semver.valid(minPlatformVersion)) {
      return {
        valid: false,
        error: `Invalid platform version format: ${minPlatformVersion}`,
        field: 'platformVersion',
      };
    }

    if (!semver.gte(this.platformVersion, minPlatformVersion)) {
      return {
        valid: false,
        error: `Platform version ${this.platformVersion} does not meet minimum requirement: ${minPlatformVersion}`,
        field: 'platformVersion',
      };
    }

    // Check if using a very old version
    const majorDiff = semver.major(this.platformVersion) - semver.major(minPlatformVersion);
    if (majorDiff > 2) {
      return {
        valid: true,
        warning: `App requires platform version ${minPlatformVersion}, but current version is ${this.platformVersion}. Consider updating the app.`,
        field: 'platformVersion',
      };
    }

    return { valid: true };
  }

  async checkDependencies(dependencies?: Record<string, string>): Promise<{
    valid: boolean;
    error?: string;
    warning?: string;
    field?: string;
  }> {
    if (!dependencies) {
      return { valid: true };
    }

    const errors: string[] = [];
    const warnings: string[] = [];

    for (const [name, version] of Object.entries(dependencies)) {
      if (!semver.validRange(version)) {
        errors.push(`Invalid dependency version format for ${name}: ${version}`);
      }

      // Check if dependency is available in platform
      const isAvailable = await this.checkDependencyAvailability(name, version);
      if (!isAvailable) {
        errors.push(`Dependency ${name}@${version} is not available in the platform`);
      }

      // Check for deprecated dependencies
      const isDeprecated = await this.checkDependencyDeprecation(name);
      if (isDeprecated) {
        warnings.push(`Dependency ${name} is deprecated and should be replaced`);
      }
    }

    if (errors.length > 0) {
      return {
        valid: false,
        error: errors.join('; '),
        field: 'dependencies',
      };
    }

    if (warnings.length > 0) {
      return {
        valid: true,
        warning: warnings.join('; '),
        field: 'dependencies',
      };
    }

    return { valid: true };
  }

  async checkPermissions(permissions: string[]): Promise<{
    valid: boolean;
    error?: string;
    warning?: string;
    field?: string;
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const permission of permissions) {
      // Check if permission exists
      const exists = await this.checkPermissionExists(permission);
      if (!exists) {
        errors.push(`Permission ${permission} does not exist`);
      }

      // Check if permission is deprecated
      const isDeprecated = await this.checkPermissionDeprecation(permission);
      if (isDeprecated) {
        warnings.push(`Permission ${permission} is deprecated and will be removed`);
      }

      // Check for dangerous permissions
      const isDangerous = await this.checkPermissionDanger(permission);
      if (isDangerous) {
        warnings.push(`Permission ${permission} requires special approval`);
      }
    }

    if (errors.length > 0) {
      return {
        valid: false,
        error: errors.join('; '),
        field: 'permissions',
      };
    }

    if (warnings.length > 0) {
      return {
        valid: true,
        warning: warnings.join('; '),
        field: 'permissions',
      };
    }

    return { valid: true };
  }

  async generateMigrationPath(manifest: AppManifest): Promise<string[]> {
    const steps: string[] = [];

    // API version migration
    if (!this.supportedApiVersions.includes(manifest.apiVersion)) {
      const targetVersion = this.supportedApiVersions[this.supportedApiVersions.length - 1];
      steps.push(`Update API version from ${manifest.apiVersion} to ${targetVersion}`);
    }

    // Platform version migration
    if (!semver.gte(this.platformVersion, manifest.minPlatformVersion)) {
      steps.push(`Update minimum platform version requirement to ${this.platformVersion}`);
    }

    // Dependencies migration
    if (manifest.dependencies) {
      for (const [name, version] of Object.entries(manifest.dependencies)) {
        const isAvailable = await this.checkDependencyAvailability(name, version);
        if (!isAvailable) {
          steps.push(`Replace or update dependency ${name}@${version}`);
        }
      }
    }

    // Permissions migration
    for (const permission of manifest.permissions) {
      const exists = await this.checkPermissionExists(permission);
      if (!exists) {
        steps.push(`Remove or replace permission ${permission}`);
      }
    }

    return steps;
  }

  async getMigrationGuide(fromVersion: string, toVersion: string): Promise<MigrationPath | null> {
    // This would typically fetch from a migration guide database
    // For now, return a basic migration path
    const steps = [
      {
        step: 1,
        description: 'Update API version',
        action: 'Update manifest.apiVersion',
        required: true,
      },
      {
        step: 2,
        description: 'Update dependencies',
        action: 'Update package.json dependencies',
        required: true,
      },
      {
        step: 3,
        description: 'Test compatibility',
        action: 'Run compatibility tests',
        required: true,
      },
    ];

    return {
      fromVersion,
      toVersion,
      steps,
      estimatedTime: '2-4 hours',
      risk: 'medium',
    };
  }

  async autoMigrate(manifest: AppManifest): Promise<AppManifest> {
    if (!this.autoMigration) {
      throw new Error('Auto-migration is disabled');
    }

    const validation = await this.validateCompatibility(manifest);
    if (validation.valid) {
      return manifest;
    }

    // Perform automatic migrations
    const migratedManifest = { ...manifest };

    // Update API version to latest supported
    if (!validation.compatibility.apiVersion) {
      const latestVersion = this.supportedApiVersions[this.supportedApiVersions.length - 1];
      if (latestVersion) {
        migratedManifest.apiVersion = latestVersion;
      }
    }

    // Update platform version requirement
    if (!validation.compatibility.platformVersion) {
      migratedManifest.minPlatformVersion = this.platformVersion;
    }

    return migratedManifest;
  }

  private async checkDependencyAvailability(_name: string, _version: string): Promise<boolean> {
    // This would check against a platform dependency registry
    // For now, return true for common dependencies
    const commonDeps = ['react', 'react-dom', 'typescript', 'zod'];
    return commonDeps.includes(_name);
  }

  private async checkDependencyDeprecation(_name: string): Promise<boolean> {
    // This would check against a deprecation registry
    // For now, return false
    return false;
  }

  private async checkPermissionExists(permission: string): Promise<boolean> {
    // This would check against a permission registry
    // For now, return true for common permissions
    const commonPermissions = ['storage', 'clipboard', 'file-system:read', 'file-system:write'];
    return commonPermissions.includes(permission);
  }

  private async checkPermissionDeprecation(_permission: string): Promise<boolean> {
    // This would check against a deprecation registry
    // For now, return false
    return false;
  }

  private async checkPermissionDanger(permission: string): Promise<boolean> {
    // This would check against a danger registry
    const dangerousPermissions = ['admin', 'system', 'root'];
    return dangerousPermissions.includes(permission);
  }
}
