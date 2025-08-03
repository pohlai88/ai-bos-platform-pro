import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PolicyEnforcer } from './PolicyEnforcer';
import { SecurityPolicies, DataRecord, User, AuditEvent } from './types';

describe('Security Policy Enforcer', () => {
    let policyEnforcer: PolicyEnforcer;
    let mockPolicies: SecurityPolicies;

    beforeEach(() => {
        mockPolicies = {
            'data-retention': {
                id: 'SEC-RETENTION-001',
                name: 'Data Retention Policy',
                description: 'Test retention policy',
                maxAge: '7y',
                autoArchive: true,
                archiveLocation: 'cold-storage',
                retentionRules: {
                    'user-data': {
                        period: '3y',
                        description: 'User account data',
                        autoDelete: true
                    },
                    'audit-logs': {
                        period: '10y',
                        description: 'Audit logs',
                        autoDelete: false,
                        immutable: true
                    }
                }
            },
            'access-control': {
                id: 'SEC-RBAC-001',
                name: 'Role-Based Access Control',
                description: 'Test access control policy',
                source: 'OWASP-2024-RBAC',
                rbac: true,
                mfa: 'required',
                'session-timeout': '8h',
                'max-login-attempts': 5,
                'lockout-duration': '30m',
                'password-policy': {
                    minLength: 12,
                    requireUppercase: true,
                    requireLowercase: true,
                    requireNumbers: true,
                    requireSpecialChars: true,
                    maxAge: '90d'
                },
                roles: {
                    'admin': {
                        permissions: ['*'],
                        description: 'Full system access'
                    },
                    'user': {
                        permissions: ['read:own', 'write:own', 'ai:query'],
                        description: 'Standard user access'
                    },
                    'ai-operator': {
                        permissions: ['ai:manage', 'ai:monitor', 'read:ai-logs'],
                        description: 'AI system operator'
                    }
                }
            },
            audit: {
                id: 'SEC-AUDIT-001',
                name: 'Audit and Logging Policy',
                description: 'Test audit policy',
                source: 'ISO-27001-Audit',
                logging: 'all',
                retention: '10y',
                encryption: true,
                immutable: true,
                events: {
                    'authentication': {
                        enabled: true,
                        level: 'info',
                        fields: ['userId', 'timestamp', 'ip', 'userAgent', 'success']
                    },
                    'authorization': {
                        enabled: true,
                        level: 'info',
                        fields: ['userId', 'resource', 'action', 'granted', 'reason']
                    }
                }
            },
            encryption: {
                id: 'SEC-ENC-001',
                name: 'Encryption Policy',
                description: 'Test encryption policy',
                source: 'NIST-SP-800-53',
                atRest: 'AES-256',
                inTransit: 'TLS-1.3',
                keyRotation: '90d',
                algorithm: 'RSA-4096',
                keyManagement: {
                    keyStorage: 'hardware-security-module',
                    keyBackup: true,
                    keyRecovery: true,
                    keyEscrow: false
                },
                dataClassification: {
                    'public': {
                        encryption: 'none',
                        description: 'Public information'
                    },
                    'confidential': {
                        encryption: 'at-rest-and-transit',
                        description: 'Sensitive business data'
                    }
                }
            },
            privacy: {
                id: 'SEC-PRIVACY-001',
                name: 'Privacy and Data Protection',
                description: 'Test privacy policy',
                source: 'GDPR-Article-25',
                dataMinimization: true,
                purposeLimitation: true,
                consentManagement: true,
                rightToErasure: true,
                dataPortability: true,
                privacyByDesign: true,
                dataCategories: {
                    'personal': {
                        processing: 'explicit-consent',
                        retention: 'purpose-limited',
                        anonymization: 'required'
                    },
                    'ai-training': {
                        processing: 'opt-in',
                        retention: 'training-period',
                        anonymization: 'required',
                        deletion: 'on-request'
                    }
                }
            },
            compliance: {
                id: 'SEC-COMPLIANCE-001',
                name: 'Compliance Framework',
                description: 'Test compliance policy',
                frameworks: {
                    'gdpr': {
                        enabled: true,
                        version: '2018',
                        requirements: ['consent', 'erasure', 'portability', 'breach-notification']
                    },
                    'iso27001': {
                        enabled: true,
                        version: '2022',
                        requirements: ['information-security', 'risk-management', 'continuous-improvement']
                    }
                },
                monitoring: {
                    continuous: true,
                    automated: true,
                    alerts: true,
                    reporting: 'monthly'
                }
            }
        };

        policyEnforcer = new PolicyEnforcer(mockPolicies);
    });

    describe('Data Retention Enforcement', () => {
        it('should enforce data retention policies', async () => {
            const oldData: DataRecord = {
                id: 'test-data-1',
                type: 'user-data',
                createdAt: new Date(Date.now() - 4 * 365 * 24 * 60 * 60 * 1000), // 4 years ago
                updatedAt: new Date(),
                owner: 'user123',
                classification: 'confidential'
            };

            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            await policyEnforcer.enforceDataRetention(oldData);

            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining('Deleting data: test-data-1')
            );

            consoleSpy.mockRestore();
        });

        it('should handle different data types with specific retention rules', async () => {
            const auditData: DataRecord = {
                id: 'audit-data-1',
                type: 'audit-logs',
                createdAt: new Date(Date.now() - 5 * 365 * 24 * 60 * 60 * 1000), // 5 years ago
                updatedAt: new Date(),
                owner: 'system',
                classification: 'restricted'
            };

            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            await policyEnforcer.enforceDataRetention(auditData);

            // Audit logs should not be auto-deleted due to immutable flag
            expect(consoleSpy).not.toHaveBeenCalledWith(
                expect.stringContaining('Deleting data: audit-data-1')
            );

            consoleSpy.mockRestore();
        });
    });

    describe('Access Control Enforcement', () => {
        it('should enforce MFA requirements', async () => {
            const user: User = {
                id: 'user123',
                email: 'test@example.com',
                roles: ['user'],
                permissions: ['read:own', 'write:own'],
                mfaEnabled: false,
                lastActive: new Date(),
                failedLoginAttempts: 0,
                accountLocked: false,
                passwordLastChanged: new Date()
            };

            const result = await policyEnforcer.enforceAccessControl(user, 'user-data', 'read');

            expect(result).toBe(false);
        });

        it('should enforce session timeout', async () => {
            const user: User = {
                id: 'user123',
                email: 'test@example.com',
                roles: ['user'],
                permissions: ['read:own', 'write:own'],
                mfaEnabled: true,
                lastActive: new Date(Date.now() - 10 * 60 * 60 * 1000), // 10 hours ago
                failedLoginAttempts: 0,
                accountLocked: false,
                passwordLastChanged: new Date()
            };

            const result = await policyEnforcer.enforceAccessControl(user, 'user-data', 'read');

            expect(result).toBe(false);
        });

        it('should enforce role-based permissions', async () => {
            const user: User = {
                id: 'user123',
                email: 'test@example.com',
                roles: ['user'],
                permissions: ['read:own', 'write:own'],
                mfaEnabled: true,
                lastActive: new Date(),
                failedLoginAttempts: 0,
                accountLocked: false,
                passwordLastChanged: new Date()
            };

            // User should not have admin permissions
            const result = await policyEnforcer.enforceAccessControl(user, 'system-config', 'write');

            expect(result).toBe(false);
        });

        it('should allow admin access', async () => {
            const admin: User = {
                id: 'admin123',
                email: 'admin@example.com',
                roles: ['admin'],
                permissions: ['*'],
                mfaEnabled: true,
                lastActive: new Date(),
                failedLoginAttempts: 0,
                accountLocked: false,
                passwordLastChanged: new Date()
            };

            const result = await policyEnforcer.enforceAccessControl(admin, 'system-config', 'write');

            expect(result).toBe(true);
        });

        it('should enforce login attempt limits', async () => {
            const user: User = {
                id: 'user123',
                email: 'test@example.com',
                roles: ['user'],
                permissions: ['read:own', 'write:own'],
                mfaEnabled: true,
                lastActive: new Date(),
                failedLoginAttempts: 6, // Exceeds max of 5
                accountLocked: false,
                passwordLastChanged: new Date()
            };

            const result = await policyEnforcer.enforceAccessControl(user, 'user-data', 'read');

            expect(result).toBe(false);
        });
    });

    describe('Password Policy Validation', () => {
        it('should validate strong passwords', () => {
            const strongPassword = 'StrongPass123!';
            const result = policyEnforcer.validatePassword(strongPassword);

            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should reject weak passwords', () => {
            const weakPassword = 'weak';
            const result = policyEnforcer.validatePassword(weakPassword);

            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors).toContain('Password must be at least 12 characters');
        });

        it('should require uppercase letters', () => {
            const password = 'lowercase123!';
            const result = policyEnforcer.validatePassword(password);

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain uppercase letters');
        });

        it('should require lowercase letters', () => {
            const password = 'UPPERCASE123!';
            const result = policyEnforcer.validatePassword(password);

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain lowercase letters');
        });

        it('should require numbers', () => {
            const password = 'NoNumbers!';
            const result = policyEnforcer.validatePassword(password);

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain numbers');
        });

        it('should require special characters', () => {
            const password = 'NoSpecialChars123';
            const result = policyEnforcer.validatePassword(password);

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain special characters');
        });
    });

    describe('Audit Logging Enforcement', () => {
        it('should log audit events', async () => {
            const auditEvent: AuditEvent = {
                type: 'authentication',
                timestamp: new Date(),
                userId: 'user123',
                resource: 'user-data',
                action: 'login',
                success: true,
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0'
            };

            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            await policyEnforcer.enforceAuditLogging(auditEvent);

            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining('[AUDIT-INFO] authentication:')
            );

            consoleSpy.mockRestore();
        });
    });

    describe('Privacy Enforcement', () => {
        it('should enforce explicit consent for personal data', async () => {
            const personalData: DataRecord = {
                id: 'personal-data-1',
                type: 'personal',
                createdAt: new Date(),
                updatedAt: new Date(),
                owner: 'user123',
                classification: 'confidential',
                consentGiven: false
            };

            await expect(
                policyEnforcer.enforcePrivacy(personalData, 'personal')
            ).rejects.toThrow('Explicit consent required for personal data processing');
        });

        it('should allow processing with explicit consent', async () => {
            const personalData: DataRecord = {
                id: 'personal-data-2',
                type: 'personal',
                createdAt: new Date(),
                updatedAt: new Date(),
                owner: 'user123',
                classification: 'confidential',
                consentGiven: true
            };

            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            await policyEnforcer.enforcePrivacy(personalData, 'personal');

            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining('Anonymizing data: personal-data-2')
            );

            consoleSpy.mockRestore();
        });
    });

    describe('Compliance Monitoring', () => {
        it('should generate compliance reports', async () => {
            const report = await policyEnforcer.monitorCompliance();

            expect(report).toBeDefined();
            expect(report.timestamp).toBeInstanceOf(Date);
            expect(report.frameworks).toBeDefined();
            expect(report.violations).toBeInstanceOf(Array);
            expect(['compliant', 'non-compliant']).toContain(report.status);
        });
    });

    describe('Duration Parsing', () => {
        it('should parse various duration formats', () => {
            const enforcer = policyEnforcer as any; // Access private method for testing

            expect(enforcer.parseDuration('30s')).toBe(30000);
            expect(enforcer.parseDuration('5m')).toBe(300000);
            expect(enforcer.parseDuration('2h')).toBe(7200000);
            expect(enforcer.parseDuration('1d')).toBe(86400000);
            expect(enforcer.parseDuration('1w')).toBe(604800000);
            expect(enforcer.parseDuration('1y')).toBe(31536000000);
        });

        it('should throw error for invalid duration format', () => {
            const enforcer = policyEnforcer as any;

            expect(() => enforcer.parseDuration('invalid')).toThrow('Invalid duration format: invalid');
        });
    });
});
