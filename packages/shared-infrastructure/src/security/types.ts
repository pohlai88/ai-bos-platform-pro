// Security Types for AI-BOS

export interface SecurityPolicies {
    'data-retention': DataRetentionPolicy;
    'access-control': AccessControlPolicy;
    audit: AuditPolicy;
    encryption: EncryptionPolicy;
    privacy: PrivacyPolicy;
    compliance: CompliancePolicy;
}

export interface DataRetentionPolicy {
    id: string;
    name: string;
    description: string;
    maxAge: string;
    autoArchive: boolean;
    archiveLocation: string;
    retentionRules: Record<string, RetentionRule>;
}

export interface RetentionRule {
    period: string;
    description: string;
    autoDelete: boolean;
    immutable?: boolean;
    anonymize?: boolean;
    aggregate?: boolean;
}

export interface AccessControlPolicy {
    id: string;
    name: string;
    description: string;
    source: string;
    rbac: boolean;
    mfa: 'required' | 'optional' | 'disabled';
    'session-timeout': string;
    'max-login-attempts': number;
    'lockout-duration': string;
    'password-policy': PasswordPolicy;
    roles: Record<string, RoleDefinition>;
}

export interface PasswordPolicy {
    minLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumbers: boolean;
    requireSpecialChars: boolean;
    maxAge: string;
}

export interface RoleDefinition {
    permissions: string[];
    description: string;
}

export interface AuditPolicy {
    id: string;
    name: string;
    description: string;
    source: string;
    logging: 'all' | 'selective' | 'none';
    retention: string;
    encryption: boolean;
    immutable: boolean;
    events: Record<string, AuditEventConfig>;
}

export interface AuditEventConfig {
    enabled: boolean;
    level: 'debug' | 'info' | 'warn' | 'error';
    fields: string[];
}

export interface EncryptionPolicy {
    id: string;
    name: string;
    description: string;
    source: string;
    atRest: string;
    inTransit: string;
    keyRotation: string;
    algorithm: string;
    keyManagement: KeyManagement;
    dataClassification: Record<string, DataClassification>;
}

export interface KeyManagement {
    keyStorage: string;
    keyBackup: boolean;
    keyRecovery: boolean;
    keyEscrow: boolean;
}

export interface DataClassification {
    encryption: 'none' | 'at-rest' | 'at-rest-and-transit';
    description: string;
    keyRotation?: string;
}

export interface PrivacyPolicy {
    id: string;
    name: string;
    description: string;
    source: string;
    dataMinimization: boolean;
    purposeLimitation: boolean;
    consentManagement: boolean;
    rightToErasure: boolean;
    dataPortability: boolean;
    privacyByDesign: boolean;
    dataCategories: Record<string, DataCategory>;
}

export interface DataCategory {
    processing: 'explicit-consent' | 'legitimate-interest' | 'opt-in';
    retention: string;
    anonymization?: 'required' | 'optional' | 'none';
    encryption?: 'required' | 'optional' | 'none';
    access?: 'role-based' | 'owner-only' | 'public';
    deletion?: 'on-request' | 'automatic' | 'never';
}

export interface CompliancePolicy {
    id: string;
    name: string;
    description: string;
    frameworks: Record<string, ComplianceFramework>;
    monitoring: ComplianceMonitoring;
}

export interface ComplianceFramework {
    enabled: boolean;
    version: string;
    requirements: string[];
}

export interface ComplianceMonitoring {
    continuous: boolean;
    automated: boolean;
    alerts: boolean;
    reporting: string;
}

// Data and User Types
export interface DataRecord {
    id: string;
    type: string;
    createdAt: Date;
    updatedAt: Date;
    owner: string;
    classification: string;
    consentGiven?: boolean;
    metadata?: Record<string, unknown>;
}

export interface User {
    id: string;
    email: string;
    roles: string[];
    permissions: string[];
    mfaEnabled: boolean;
    lastActive: Date;
    failedLoginAttempts: number;
    accountLocked: boolean;
    passwordLastChanged: Date;
    metadata?: Record<string, unknown>;
}

export interface AuditEvent {
    type: string;
    timestamp: Date;
    userId: string;
    resource: string;
    action: string;
    success: boolean;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, unknown>;
}

export interface PolicyViolation {
    type: string;
    timestamp: Date;
    details: Record<string, unknown>;
    severity: 'low' | 'medium' | 'high' | 'critical';
    resolved?: boolean;
    resolutionNotes?: string;
}

// Security Event Types
export interface SecurityEvent {
    type: 'authentication' | 'authorization' | 'data-access' | 'ai-interaction' | 'system-change';
    timestamp: Date;
    userId: string;
    details: Record<string, unknown>;
    severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface AuthenticationEvent extends SecurityEvent {
    type: 'authentication';
    method: 'password' | 'mfa' | 'sso' | 'api-key';
    success: boolean;
    ipAddress: string;
    userAgent: string;
    location?: string;
}

export interface AuthorizationEvent extends SecurityEvent {
    type: 'authorization';
    resource: string;
    action: string;
    granted: boolean;
    reason?: string;
    permissions: string[];
}

export interface DataAccessEvent extends SecurityEvent {
    type: 'data-access';
    dataType: string;
    operation: 'read' | 'write' | 'delete' | 'export';
    recordCount: number;
    dataClassification: string;
}

export interface AIInteractionEvent extends SecurityEvent {
    type: 'ai-interaction';
    model: string;
    tokens: number;
    cost: number;
    responseTime: number;
    queryType: string;
    contentFiltered: boolean;
}

export interface SystemChangeEvent extends SecurityEvent {
    type: 'system-change';
    change: string;
    before: unknown;
    after: unknown;
    adminId: string;
    approvalRequired: boolean;
    approvedBy?: string;
}

// Compliance Types
export interface ComplianceCheck {
    framework: string;
    requirement: string;
    status: 'pass' | 'fail' | 'warning';
    details: string;
    evidence?: string[];
    lastChecked: Date;
    nextCheck: Date;
}

export interface ComplianceReport {
    timestamp: Date;
    frameworks: Record<string, FrameworkCompliance>;
    violations: PolicyViolation[];
    status: 'compliant' | 'non-compliant';
    summary: {
        totalChecks: number;
        passedChecks: number;
        failedChecks: number;
        warningChecks: number;
    };
}

export interface FrameworkCompliance {
    framework: string;
    status: 'compliant' | 'non-compliant';
    violations: PolicyViolation[];
    lastChecked: Date;
    checks: ComplianceCheck[];
}

// Encryption Types
export interface EncryptionKey {
    id: string;
    algorithm: string;
    keySize: number;
    createdAt: Date;
    expiresAt: Date;
    status: 'active' | 'expired' | 'revoked';
    usage: 'encryption' | 'signing' | 'both';
}

export interface EncryptedData {
    id: string;
    keyId: string;
    algorithm: string;
    iv: string;
    ciphertext: string;
    tag?: string;
    metadata?: Record<string, unknown>;
}

// Privacy Types
export interface ConsentRecord {
    id: string;
    userId: string;
    dataCategory: string;
    purpose: string;
    granted: boolean;
    grantedAt: Date;
    revokedAt?: Date;
    method: 'explicit' | 'implicit' | 'opt-out';
    evidence: string;
}

export interface DataSubjectRequest {
    id: string;
    userId: string;
    type: 'access' | 'rectification' | 'erasure' | 'portability' | 'restriction';
    status: 'pending' | 'processing' | 'completed' | 'rejected';
    requestedAt: Date;
    completedAt?: Date;
    details: Record<string, unknown>;
}

// Security Metrics
export interface SecurityMetrics {
    timestamp: Date;
    period: string;
    authentication: {
        totalAttempts: number;
        successfulLogins: number;
        failedLogins: number;
        mfaUsage: number;
        averageResponseTime: number;
    };
    authorization: {
        totalRequests: number;
        grantedRequests: number;
        deniedRequests: number;
        violations: number;
    };
    dataAccess: {
        totalAccess: number;
        readOperations: number;
        writeOperations: number;
        deleteOperations: number;
        sensitiveDataAccess: number;
    };
    compliance: {
        totalChecks: number;
        compliantFrameworks: number;
        violations: number;
        auditEvents: number;
    };
}
