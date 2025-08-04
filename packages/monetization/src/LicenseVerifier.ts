import { createClient } from 'redis';
import jwt from 'jsonwebtoken';
import { AuditLogger } from '@aibos/audit-logger';
import { License, LicenseStatus, LicenseType, LicenseSchema, LicenseStatusSchema } from './types';

export class LicenseVerifier {
  private redis: ReturnType<typeof createClient>;
  private auditLogger: AuditLogger;
  private jwtSecret: string;
  private checkInterval: number;
  private gracePeriod: number;

  constructor(
    redisUrl: string,
    auditLogger: AuditLogger,
    jwtSecret: string,
    checkInterval: number = 3600000, // 1 hour
    gracePeriod: number = 86400000 // 24 hours
  ) {
    this.redis = createClient({ url: redisUrl });
    this.auditLogger = auditLogger;
    this.jwtSecret = jwtSecret;
    this.checkInterval = checkInterval;
    this.gracePeriod = gracePeriod;
    this.initializeRedis();
  }

  async initializeRedis(): Promise<void> {
    try {
      await this.redis.connect();
      this.auditLogger.info('LicenseVerifier: Redis connected');
    } catch (error) {
      this.auditLogger.error('LicenseVerifier: Failed to connect to Redis', { error });
      throw error;
    }
  }

  /**
   * Create a new license
   */
  async createLicense(
    appId: string,
    userId: string,
    type: LicenseType,
    features: string[],
    expiresAt?: Date,
    metadata?: Record<string, unknown>
  ): Promise<License> {
    const license: License = {
      id: this.generateLicenseId(),
      appId,
      userId,
      type,
      status: 'active',
      issuedAt: new Date(),
      expiresAt,
      features,
      metadata,
    };

    const validated = LicenseSchema.parse(license);

    // Store in Redis
    await this.storeLicense(validated);

    // Generate JWT token
    const token = this.generateLicenseToken(validated);

    // Log license creation
    await this.auditLogger.log('license_created', {
      licenseId: validated.id,
      appId,
      userId,
      type,
      features,
      expiresAt,
    });

    this.auditLogger.info('License created', {
      licenseId: validated.id,
      appId,
      userId,
      type,
    });

    return validated;
  }

  /**
   * Verify a license
   */
  async verifyLicense(
    licenseToken: string,
    appId: string,
    requiredFeatures?: string[]
  ): Promise<{ valid: boolean; license?: License; reason?: string }> {
    try {
      // Verify JWT token
      const decoded = jwt.verify(licenseToken, this.jwtSecret) as any;
      const licenseId = decoded.licenseId;

      // Get license from Redis
      const license = await this.getLicense(licenseId);
      if (!license) {
        return { valid: false, reason: 'License not found' };
      }

      // Check if license belongs to the app
      if (license.appId !== appId) {
        return { valid: false, reason: 'License does not belong to this app' };
      }

      // Check license status
      if (license.status !== 'active') {
        return { valid: false, reason: `License is ${license.status}` };
      }

      // Check expiration
      if (license.expiresAt && license.expiresAt < new Date()) {
        // Check grace period
        const gracePeriodEnd = new Date(license.expiresAt.getTime() + this.gracePeriod);
        if (gracePeriodEnd < new Date()) {
          await this.updateLicenseStatus(licenseId, 'expired');
          return { valid: false, reason: 'License has expired' };
        }
      }

      // Check required features
      if (requiredFeatures && requiredFeatures.length > 0) {
        const missingFeatures = requiredFeatures.filter(
          (feature) => !license.features.includes(feature)
        );
        if (missingFeatures.length > 0) {
          return { valid: false, reason: `Missing features: ${missingFeatures.join(', ')}` };
        }
      }

      // Log verification
      await this.auditLogger.log('license_verified', {
        licenseId,
        appId,
        userId: license.userId,
        valid: true,
      });

      return { valid: true, license };
    } catch (error) {
      this.auditLogger.error('License verification failed', { error, licenseToken });

      await this.auditLogger.log('license_verification_failed', {
        licenseToken: licenseToken.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : String(error),
      });

      return { valid: false, reason: 'Invalid license token' };
    }
  }

  /**
   * Update license status
   */
  async updateLicenseStatus(
    licenseId: string,
    status: LicenseStatus,
    reason?: string
  ): Promise<void> {
    const license = await this.getLicense(licenseId);
    if (!license) {
      throw new Error('License not found');
    }

    const updatedLicense: License = {
      ...license,
      status,
    };

    const validated = LicenseStatusSchema.parse(status);
    await this.storeLicense(updatedLicense);

    await this.auditLogger.log('license_status_updated', {
      licenseId,
      oldStatus: license.status,
      newStatus: status,
      reason,
    });

    this.auditLogger.info('License status updated', {
      licenseId,
      oldStatus: license.status,
      newStatus: status,
      reason,
    });
  }

  /**
   * Get license by ID
   */
  async getLicense(licenseId: string): Promise<License | null> {
    try {
      const licenseData = await this.redis.get(`license:${licenseId}`);
      if (!licenseData) {
        return null;
      }

      const license = JSON.parse(licenseData);
      return LicenseSchema.parse({
        ...license,
        issuedAt: new Date(license.issuedAt),
        expiresAt: license.expiresAt ? new Date(license.expiresAt) : undefined,
      });
    } catch (error) {
      this.auditLogger.error('Failed to get license', { licenseId, error });
      return null;
    }
  }

  /**
   * Get licenses for an app
   */
  async getLicensesForApp(appId: string): Promise<License[]> {
    try {
      const pattern = `license:${appId}:*`;
      const keys = await this.redis.keys(pattern);

      const licenses: License[] = [];

      for (const key of keys) {
        const licenseData = await this.redis.get(key);
        if (licenseData) {
          const license = JSON.parse(licenseData);
          const parsed = LicenseSchema.parse({
            ...license,
            issuedAt: new Date(license.issuedAt),
            expiresAt: license.expiresAt ? new Date(license.expiresAt) : undefined,
          });
          licenses.push(parsed);
        }
      }

      return licenses;
    } catch (error) {
      this.auditLogger.error('Failed to get licenses for app', { appId, error });
      return [];
    }
  }

  /**
   * Get licenses for a user
   */
  async getLicensesForUser(userId: string): Promise<License[]> {
    try {
      const pattern = `license:*:${userId}:*`;
      const keys = await this.redis.keys(pattern);

      const licenses: License[] = [];

      for (const key of keys) {
        const licenseData = await this.redis.get(key);
        if (licenseData) {
          const license = JSON.parse(licenseData);
          const parsed = LicenseSchema.parse({
            ...license,
            issuedAt: new Date(license.issuedAt),
            expiresAt: license.expiresAt ? new Date(license.expiresAt) : undefined,
          });
          licenses.push(parsed);
        }
      }

      return licenses;
    } catch (error) {
      this.auditLogger.error('Failed to get licenses for user', { userId, error });
      return [];
    }
  }

  /**
   * Revoke a license
   */
  async revokeLicense(licenseId: string, reason?: string): Promise<void> {
    await this.updateLicenseStatus(licenseId, 'revoked', reason);
  }

  /**
   * Suspend a license
   */
  async suspendLicense(licenseId: string, reason?: string): Promise<void> {
    await this.updateLicenseStatus(licenseId, 'suspended', reason);
  }

  /**
   * Reactivate a license
   */
  async reactivateLicense(licenseId: string): Promise<void> {
    await this.updateLicenseStatus(licenseId, 'active');
  }

  /**
   * Get license statistics
   */
  async getLicenseStats(appId?: string): Promise<{
    totalLicenses: number;
    activeLicenses: number;
    expiredLicenses: number;
    suspendedLicenses: number;
    revokedLicenses: number;
    licensesByType: Record<LicenseType, number>;
  }> {
    try {
      const pattern = appId ? `license:${appId}:*` : 'license:*';
      const keys = await this.redis.keys(pattern);

      const stats = {
        totalLicenses: keys.length,
        activeLicenses: 0,
        expiredLicenses: 0,
        suspendedLicenses: 0,
        revokedLicenses: 0,
        licensesByType: {
          free: 0,
          basic: 0,
          pro: 0,
          enterprise: 0,
          custom: 0,
        } as Record<LicenseType, number>,
      };

      for (const key of keys) {
        const licenseData = await this.redis.get(key);
        if (licenseData) {
          const license = JSON.parse(licenseData);

          // Count by status
          switch (license.status) {
            case 'active':
              stats.activeLicenses++;
              break;
            case 'expired':
              stats.expiredLicenses++;
              break;
            case 'suspended':
              stats.suspendedLicenses++;
              break;
            case 'revoked':
              stats.revokedLicenses++;
              break;
          }

          // Count by type
          if (license.type in stats.licensesByType) {
            stats.licensesByType[license.type as LicenseType]++;
          }
        }
      }

      return stats;
    } catch (error) {
      this.auditLogger.error('Failed to get license stats', { appId, error });
      return {
        totalLicenses: 0,
        activeLicenses: 0,
        expiredLicenses: 0,
        suspendedLicenses: 0,
        revokedLicenses: 0,
        licensesByType: {
          free: 0,
          basic: 0,
          pro: 0,
          enterprise: 0,
          custom: 0,
        },
      };
    }
  }

  private generateLicenseId(): string {
    return `lic_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateLicenseToken(license: License): string {
    const payload = {
      licenseId: license.id,
      appId: license.appId,
      userId: license.userId,
      type: license.type,
      issuedAt: license.issuedAt.getTime(),
    };

    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: license.expiresAt
        ? Math.floor((license.expiresAt.getTime() - Date.now()) / 1000)
        : '1y',
    });
  }

  private async storeLicense(license: License): Promise<void> {
    const key = `license:${license.appId}:${license.userId}:${license.id}`;
    const licenseData = JSON.stringify(license);

    // Store with expiration if specified
    if (license.expiresAt) {
      const ttl = Math.ceil((license.expiresAt.getTime() - Date.now()) / 1000);
      await this.redis.setEx(key, ttl, licenseData);
    } else {
      await this.redis.set(key, licenseData);
    }
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}
