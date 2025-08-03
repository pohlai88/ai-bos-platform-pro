import jwt from 'jsonwebtoken';
import { AuthPayload, AuthResult, TokenConfig } from './types';

// Simple in-memory token blacklist (in production, use Redis)
class TokenBlacklist {
    private blacklistedTokens = new Map<string, Date>();

    async set(token: string, expiry: Date): Promise<void> {
        this.blacklistedTokens.set(token, expiry);
        
        // Clean up expired tokens
        const now = new Date();
        for (const [token, expiry] of this.blacklistedTokens.entries()) {
            if (expiry < now) {
                this.blacklistedTokens.delete(token);
            }
        }
    }

    async has(token: string): Promise<boolean> {
        return this.blacklistedTokens.has(token);
    }

    async clear(): Promise<void> {
        this.blacklistedTokens.clear();
    }
}

export class TokenService {
    private readonly jwtSecret: string;
    private readonly refreshSecret: string;
    private readonly tokenExpiry: number;
    private readonly refreshExpiry: number;
    private readonly tokenBlacklist: TokenBlacklist;

    constructor(config: TokenConfig) {
        this.jwtSecret = config.secret;
        this.refreshSecret = config.refreshSecret;
        this.tokenExpiry = this.parseExpiry(config.expiresIn);
        this.refreshExpiry = this.parseExpiry(config.refreshExpiresIn);
        this.tokenBlacklist = new TokenBlacklist();
    }

    private parseExpiry(expiry: string): number {
        // Convert expiry string to milliseconds
        const match = expiry.match(/^(\d+)([smhd])$/);
        if (!match || !match[1] || !match[2]) {
            throw new Error(`Invalid expiry format: ${expiry}`);
        }

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case 's': return value * 1000;
            case 'm': return value * 60 * 1000;
            case 'h': return value * 60 * 60 * 1000;
            case 'd': return value * 24 * 60 * 60 * 1000;
            default: throw new Error(`Unknown expiry unit: ${unit}`);
        }
    }

    async generateJWT(payload: AuthPayload): Promise<string> {
        const token = jwt.sign(payload, this.jwtSecret, {
            expiresIn: this.tokenExpiry / 1000, // Convert to seconds for JWT
            issuer: 'ai-bos',
            audience: 'ai-bos-users',
        });
        return token;
    }

    async generateRefreshToken(payload: AuthPayload): Promise<string> {
        const refreshToken = jwt.sign(payload, this.refreshSecret, {
            expiresIn: this.refreshExpiry / 1000, // Convert to seconds for JWT
            issuer: 'ai-bos',
            audience: 'ai-bos-refresh',
        });
        return refreshToken;
    }

    async verifyToken(token: string): Promise<AuthResult> {
        try {
            // Check if token is blacklisted
            if (await this.tokenBlacklist.has(token)) {
                return {
                    success: false,
                    error: 'Token has been revoked',
                };
            }

            const decoded = jwt.verify(token, this.jwtSecret, {
                issuer: 'ai-bos',
                audience: 'ai-bos-users',
            }) as AuthPayload;

            return {
                success: true,
                user: {
                    id: decoded.userId,
                    email: decoded.email,
                    name: decoded.email.split('@')[0] ?? 'User',
                    ...(decoded.tenantId && { tenantId: decoded.tenantId }),
                    roles: decoded.roles,
                    permissions: decoded.permissions,
                },
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Invalid token',
            };
        }
    }

    async refreshToken(refreshToken: string): Promise<AuthResult> {
        try {
            const decoded = jwt.verify(refreshToken, this.refreshSecret, {
                issuer: 'ai-bos',
                audience: 'ai-bos-refresh',
            }) as AuthPayload;

            // Generate new access token
            const newToken = await this.generateJWT(decoded);

            return {
                success: true,
                token: newToken,
                user: {
                    id: decoded.userId,
                    email: decoded.email,
                    name: decoded.email.split('@')[0] ?? 'User',
                    ...(decoded.tenantId && { tenantId: decoded.tenantId }),
                    roles: decoded.roles,
                    permissions: decoded.permissions,
                },
            };
        } catch (error) {
            return {
                success: false,
                error: 'Invalid refresh token',
            };
        }
    }

    async revokeToken(token: string): Promise<void> {
        try {
            const decoded = jwt.decode(token) as AuthPayload & { exp?: number };
            const expiry = decoded.exp
                ? new Date(decoded.exp * 1000)
                : new Date(Date.now() + this.tokenExpiry);

            await this.tokenBlacklist.set(token, expiry);
        } catch (error) {
            // If we can't decode the token, still blacklist it for safety
            await this.tokenBlacklist.set(token, new Date(Date.now() + this.tokenExpiry));
        }
    }

    async isRevoked(token: string): Promise<boolean> {
        return await this.tokenBlacklist.has(token);
    }

    async clearBlacklist(): Promise<void> {
        await this.tokenBlacklist.clear();
    }

    // Utility method to generate both access and refresh tokens
    async generateTokenPair(payload: AuthPayload): Promise<AuthResult> {
        try {
            const [accessToken, refreshToken] = await Promise.all([
                this.generateJWT(payload),
                this.generateRefreshToken(payload),
            ]);

            return {
                success: true,
                token: accessToken,
                refreshToken: refreshToken,
                user: {
                    id: payload.userId,
                    email: payload.email,
                    name: payload.email.split('@')[0] ?? 'User',
                    ...(payload.tenantId && { tenantId: payload.tenantId }),
                    roles: payload.roles,
                    permissions: payload.permissions,
                },
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to generate tokens',
            };
        }
    }
}
