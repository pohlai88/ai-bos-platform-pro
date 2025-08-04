import { SecurityPolicies, DataRecord, User, AuditEvent, PolicyViolation } from './types';
export declare class PolicyEnforcer {
  private readonly policies;
  private readonly telemetry;
  constructor(policies: SecurityPolicies, telemetry?: any);
  enforceDataRetention(data: DataRecord): Promise<void>;
  enforceAccessControl(user: User, resource: string, action: string): Promise<boolean>;
  enforceAuditLogging(event: AuditEvent): Promise<void>;
  enforceEncryption(data: DataRecord, classification: string): Promise<void>;
  enforcePrivacy(data: DataRecord, category: string): Promise<void>;
  monitorCompliance(): Promise<ComplianceReport>;
  validatePassword(password: string): PasswordValidationResult;
  private parseDuration;
  private archiveData;
  private deleteData;
  private anonymizeData;
  private encryptData;
  private logAuditEvent;
  private logViolation;
  private checkFrameworkCompliance;
}
export interface ComplianceReport {
  timestamp: Date;
  frameworks: Record<string, FrameworkCompliance>;
  violations: PolicyViolation[];
  status: 'compliant' | 'non-compliant';
}
export interface FrameworkCompliance {
  framework: string;
  status: 'compliant' | 'non-compliant';
  violations: PolicyViolation[];
  lastChecked: Date;
}
export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}
