import { TokenService } from './TokenService';
import { SessionController, DeviceInfo, SessionMetadata } from './SessionController';
import { PermissionService, PermissionContext, PermissionResult, Role, Permission, PermissionPolicy, TenantPermissions } from './PermissionService';
import { AuthPayload, AuthResult, PermissionRequest, TokenConfig } from './types';

export class AuthAgent {
  private tokenService: TokenService;
  private sessionController: SessionController;
  private permissionService: PermissionService;

  constructor(config: TokenConfig) {
    this.tokenService = new TokenService(config);
    this.sessionController = new SessionController();
    this.permissionService = new PermissionService();
  }

  validatePermission(request: PermissionRequest): boolean {
    // Create a basic context for permission validation
    const context: PermissionContext = {
      userId: request.userId,
      ...(request.tenantId && { tenantId: request.tenantId }),
      userRoles: ['user'], // Default role
      userPermissions: ['read'], // Default permissions
      timestamp: new Date(),
    };

    const result = this.permissionService.validatePermission(request, context);
    return result.allowed;
  }

  validatePermissionWithContext(request: PermissionRequest, context: PermissionContext): PermissionResult {
    return this.permissionService.validatePermission(request, context);
  }

  async generateJWT(payload: AuthPayload): Promise<string> {
    return await this.tokenService.generateJWT(payload);
  }

  async verifyToken(token: string): Promise<AuthResult> {
    return await this.tokenService.verifyToken(token);
  }

  async refreshToken(token: string): Promise<AuthResult> {
    return await this.tokenService.refreshToken(token);
  }

  async generateTokenPair(payload: AuthPayload): Promise<AuthResult> {
    return await this.tokenService.generateTokenPair(payload);
  }

  async revokeToken(token: string): Promise<void> {
    await this.tokenService.revokeToken(token);
  }

  async isTokenRevoked(token: string): Promise<boolean> {
    return await this.tokenService.isRevoked(token);
  }

  // Enhanced session management methods
  createSession(
    userId: string,
    tenantId?: string,
    deviceInfo?: DeviceInfo,
    loginMethod: string = 'password'
  ): string {
    return this.sessionController.createSession(userId, tenantId, deviceInfo, loginMethod);
  }

  getSession(sessionId: string) {
    return this.sessionController.getSession(sessionId);
  }

  getSessionWithMetadata(sessionId: string) {
    return this.sessionController.getSessionWithMetadata(sessionId);
  }

  updateSessionActivity(sessionId: string, activity: string): boolean {
    return this.sessionController.updateSessionActivity(sessionId, activity);
  }

  revokeSession(sessionId: string): boolean {
    return this.sessionController.revokeSession(sessionId);
  }

  revokeUserSessions(userId: string): number {
    return this.sessionController.revokeUserSessions(userId);
  }

  revokeTenantSessions(tenantId: string): number {
    return this.sessionController.revokeTenantSessions(tenantId);
  }

  getUserSessions(userId: string) {
    return this.sessionController.getUserSessions(userId);
  }

  getTenantSessions(tenantId: string) {
    return this.sessionController.getTenantSessions(tenantId);
  }

  getActiveSessions() {
    return this.sessionController.getActiveSessions();
  }

  getSessionAnalytics() {
    return this.sessionController.getSessionAnalytics();
  }

  getSessionCount() {
    return this.sessionController.getSessionCount();
  }

  isSessionValid(sessionId: string, maxAgeHours: number = 24): boolean {
    return this.sessionController.isSessionValid(sessionId, maxAgeHours);
  }

  clearAllSessions(): number {
    return this.sessionController.clearAllSessions();
  }

  // Enhanced permission management methods
  addPermission(permission: Permission): void {
    this.permissionService.addPermission(permission);
  }

  getPermission(permissionId: string): Permission | undefined {
    return this.permissionService.getPermission(permissionId);
  }

  getAllPermissions(): Permission[] {
    return this.permissionService.getAllPermissions();
  }

  removePermission(permissionId: string): boolean {
    return this.permissionService.removePermission(permissionId);
  }

  addRole(role: Role): void {
    this.permissionService.addRole(role);
  }

  getRole(roleId: string): Role | undefined {
    return this.permissionService.getRole(roleId);
  }

  getAllRoles(): Role[] {
    return this.permissionService.getAllRoles();
  }

  removeRole(roleId: string): boolean {
    return this.permissionService.removeRole(roleId);
  }

  getRolePermissions(roleId: string): string[] {
    return this.permissionService.getRolePermissions(roleId);
  }

  addPolicy(policy: PermissionPolicy): void {
    this.permissionService.addPolicy(policy);
  }

  getPolicy(policyId: string): PermissionPolicy | undefined {
    return this.permissionService.getPolicy(policyId);
  }

  getAllPolicies(): PermissionPolicy[] {
    return this.permissionService.getAllPolicies();
  }

  removePolicy(policyId: string): boolean {
    return this.permissionService.removePolicy(policyId);
  }

  setTenantPermissions(tenantId: string, tenantPermissions: TenantPermissions): void {
    this.permissionService.setTenantPermissions(tenantId, tenantPermissions);
  }

  getTenantPermissions(tenantId: string): TenantPermissions | undefined {
    return this.permissionService.getTenantPermissions(tenantId);
  }

  removeTenantPermissions(tenantId: string): boolean {
    return this.permissionService.removeTenantPermissions(tenantId);
  }

  getUserEffectivePermissions(userRoles: string[], userPermissions: string[]): string[] {
    return this.permissionService.getUserEffectivePermissions(userRoles, userPermissions);
  }

  getPermissionsForResource(resource: string): Permission[] {
    return this.permissionService.getPermissionsForResource(resource);
  }

  getPermissionsForAction(action: string): Permission[] {
    return this.permissionService.getPermissionsForAction(action);
  }

  bulkValidatePermissions(requests: PermissionRequest[], context: PermissionContext): PermissionResult[] {
    return this.permissionService.bulkValidatePermissions(requests, context);
  }

  getPermissionAnalytics() {
    return this.permissionService.getPermissionAnalytics();
  }

  getTenantPermissionsList(_tenantId: string): string[] {
    // Enhanced version that uses the permission service
    return this.permissionService.getUserEffectivePermissions(['user'], ['read', 'write']);
  }

  cleanupExpiredSessions(maxAgeHours?: number): number {
    return this.sessionController.cleanupExpiredSessions(maxAgeHours);
  }

  // Comprehensive authentication method that creates both token and session
  async authenticateUser(
    payload: AuthPayload,
    deviceInfo?: DeviceInfo,
    loginMethod: string = 'password'
  ): Promise<{
    authResult: AuthResult;
    sessionId: string;
  }> {
    // Generate token pair
    const authResult = await this.generateTokenPair(payload);

    if (!authResult.success) {
      return { authResult, sessionId: '' };
    }

    // Create session
    const sessionId = this.createSession(
      payload.userId,
      payload.tenantId,
      deviceInfo,
      loginMethod
    );

    return { authResult, sessionId };
  }

  // Comprehensive logout method that revokes both token and session
  async logoutUser(
    token: string,
    sessionId: string,
    userId: string
  ): Promise<{
    tokenRevoked: boolean;
    sessionRevoked: boolean;
    sessionsRevoked: number;
  }> {
    // Revoke token
    await this.revokeToken(token);

    // Revoke specific session
    const sessionRevoked = this.revokeSession(sessionId);

    // Revoke all user sessions
    const sessionsRevoked = this.revokeUserSessions(userId);

    return {
      tokenRevoked: true,
      sessionRevoked,
      sessionsRevoked,
    };
  }

  // Advanced permission validation with session context
  validatePermissionWithSession(
    request: PermissionRequest,
    sessionId: string,
    additionalContext?: Partial<PermissionContext>
  ): PermissionResult {
    const session = this.getSession(sessionId);
    if (!session) {
      return {
        allowed: false,
        reason: 'Invalid session',
      };
    }

    const sessionMetadata = this.getSessionWithMetadata(sessionId);
    const deviceInfo = sessionMetadata?.metadata.deviceInfo;

    const context: PermissionContext = {
      userId: request.userId,
      ...(request.tenantId || session.tenantId ? { tenantId: request.tenantId || session.tenantId } : {}),
      userRoles: ['user'], // This would be loaded from user data
      userPermissions: ['read'], // This would be loaded from user data
      ...(deviceInfo?.ipAddress && { ipAddress: deviceInfo.ipAddress }),
      ...(deviceInfo?.userAgent && { userAgent: deviceInfo.userAgent }),
      ...(deviceInfo?.deviceType && { deviceType: deviceInfo.deviceType }),
      timestamp: new Date(),
      ...(sessionId && { sessionId }),
      ...additionalContext,
    };

    return this.permissionService.validatePermission(request, context);
  }

  // Permission management for specific tenants
  setTenantRolePermissions(tenantId: string, roleId: string, permissions: string[]): boolean {
    const tenantPermissions = this.getTenantPermissions(tenantId);
    if (!tenantPermissions) {
      return false;
    }

    const role = tenantPermissions.roles.find(r => r.id === roleId);
    if (!role) {
      return false;
    }

    role.permissions = permissions;
    this.setTenantPermissions(tenantId, tenantPermissions);
    return true;
  }

  getTenantRolePermissions(tenantId: string, roleId: string): string[] {
    const tenantPermissions = this.getTenantPermissions(tenantId);
    if (!tenantPermissions) {
      return [];
    }

    const role = tenantPermissions.roles.find(r => r.id === roleId);
    return role?.permissions || [];
  }

  // Bulk permission operations
  bulkAddPermissions(permissions: Permission[]): void {
    permissions.forEach(permission => this.addPermission(permission));
  }

  bulkAddRoles(roles: Role[]): void {
    roles.forEach(role => this.addRole(role));
  }

  bulkAddPolicies(policies: PermissionPolicy[]): void {
    policies.forEach(policy => this.addPolicy(policy));
  }

  // Permission inheritance management
  addRoleInheritance(roleId: string, inheritedRoleId: string): boolean {
    const role = this.getRole(roleId);
    if (!role) {
      return false;
    }

    if (!role.inherits) {
      role.inherits = [];
    }

    if (!role.inherits.includes(inheritedRoleId)) {
      role.inherits.push(inheritedRoleId);
      this.addRole(role);
      return true;
    }

    return false;
  }

  removeRoleInheritance(roleId: string, inheritedRoleId: string): boolean {
    const role = this.getRole(roleId);
    if (!role || !role.inherits) {
      return false;
    }

    const index = role.inherits.indexOf(inheritedRoleId);
    if (index > -1) {
      role.inherits.splice(index, 1);
      this.addRole(role);
      return true;
    }

    return false;
  }

  // Permission condition management
  addPermissionCondition(permissionId: string, condition: any): boolean {
    const permission = this.getPermission(permissionId);
    if (!permission) {
      return false;
    }

    if (!permission.conditions) {
      permission.conditions = [];
    }

    permission.conditions.push(condition);
    this.addPermission(permission);
    return true;
  }

  removePermissionCondition(permissionId: string, conditionIndex: number): boolean {
    const permission = this.getPermission(permissionId);
    if (!permission || !permission.conditions) {
      return false;
    }

    if (conditionIndex >= 0 && conditionIndex < permission.conditions.length) {
      permission.conditions.splice(conditionIndex, 1);
      this.addPermission(permission);
      return true;
    }

    return false;
  }
}
