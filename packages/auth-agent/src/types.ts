export interface User {
    id: string;
    email: string;
    name: string;
    tenantId?: string; // Make optional to handle undefined
    roles: string[];
    permissions: string[];
}

export interface Session {
    id: string;
    userId: string;
    tenantId?: string; // Make optional to handle undefined
    createdAt: Date;
    lastActive: Date;
    isActive: boolean;
}

export interface AuthPayload {
    userId: string;
    email: string;
    tenantId?: string;
    roles: string[];
    permissions: string[];
}

export interface AuthResult {
    success: boolean;
    token?: string;
    refreshToken?: string;
    user?: User;
    error?: string;
}

export interface PermissionRequest {
    userId: string;
    resource: string;
    action: string;
    tenantId?: string;
}

export interface TokenConfig {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
}
