// Session management for AI-BOS
import { Session } from './types';

export interface SessionAnalytics {
    totalSessions: number;
    activeSessions: number;
    averageSessionDuration: number;
    sessionsByTenant: Map<string, number>;
    sessionsByUser: Map<string, number>;
}

export interface DeviceInfo {
    userAgent?: string;
    ipAddress?: string;
    deviceType?: string;
    location?: string;
}

export interface SessionMetadata {
    deviceInfo?: DeviceInfo;
    loginMethod?: string;
    permissions?: string[];
    lastActivity?: string;
}

export class SessionController {
    private sessions: Map<string, Session> = new Map();
    private sessionMetadata: Map<string, SessionMetadata> = new Map();

    createSession(
        userId: string,
        tenantId?: string,
        deviceInfo?: DeviceInfo,
        loginMethod: string = 'password'
    ): string {
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const session: Session = {
            id: sessionId,
            userId,
            ...(tenantId && { tenantId }),
            createdAt: new Date(),
            lastActive: new Date(),
            isActive: true,
        };

        const metadata: SessionMetadata = {
            ...(deviceInfo && { deviceInfo }),
            loginMethod,
            lastActivity: 'Session created',
        };

        this.sessions.set(sessionId, session);
        this.sessionMetadata.set(sessionId, metadata);

        return sessionId;
    }

    getSession(sessionId: string): Session | undefined {
        const session = this.sessions.get(sessionId);
        if (session?.isActive) {
            session.lastActive = new Date();

            // Update metadata
            const metadata = this.sessionMetadata.get(sessionId);
            if (metadata) {
                metadata.lastActivity = 'Session accessed';
            }

            return session;
        }
        return undefined;
    }

    getSessionWithMetadata(sessionId: string): { session: Session; metadata: SessionMetadata } | undefined {
        const session = this.getSession(sessionId);
        const metadata = this.sessionMetadata.get(sessionId);

        if (session && metadata) {
            return { session, metadata };
        }
        return undefined;
    }

    updateSessionActivity(sessionId: string, activity: string): boolean {
        const session = this.sessions.get(sessionId);
        const metadata = this.sessionMetadata.get(sessionId);

        if (session?.isActive) {
            session.lastActive = new Date();
            if (metadata) {
                metadata.lastActivity = activity;
            }
            return true;
        }
        return false;
    }

    revokeSession(sessionId: string): boolean {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.isActive = false;

            // Update metadata
            const metadata = this.sessionMetadata.get(sessionId);
            if (metadata) {
                metadata.lastActivity = 'Session revoked';
            }

            return true;
        }
        return false;
    }

    revokeUserSessions(userId: string): number {
        let revokedCount = 0;
        for (const [, session] of this.sessions.entries()) {
            if (session.userId === userId && session.isActive) {
                session.isActive = false;

                // Update metadata
                const sessionId = session.id;
                const metadata = this.sessionMetadata.get(sessionId);
                if (metadata) {
                    metadata.lastActivity = 'Session revoked (user logout)';
                }

                revokedCount++;
            }
        }
        return revokedCount;
    }

    revokeTenantSessions(tenantId: string): number {
        let revokedCount = 0;
        for (const [, session] of this.sessions.entries()) {
            if (session.tenantId === tenantId && session.isActive) {
                session.isActive = false;

                // Update metadata
                const sessionId = session.id;
                const metadata = this.sessionMetadata.get(sessionId);
                if (metadata) {
                    metadata.lastActivity = 'Session revoked (tenant logout)';
                }

                revokedCount++;
            }
        }
        return revokedCount;
    }

    getUserSessions(userId: string): Session[] {
        const userSessions: Session[] = [];
        for (const [, session] of this.sessions.entries()) {
            if (session.userId === userId) {
                userSessions.push(session);
            }
        }
        return userSessions;
    }

    getTenantSessions(tenantId: string): Session[] {
        const tenantSessions: Session[] = [];
        for (const [, session] of this.sessions.entries()) {
            if (session.tenantId === tenantId) {
                tenantSessions.push(session);
            }
        }
        return tenantSessions;
    }

    getActiveSessions(): Session[] {
        const activeSessions: Session[] = [];
        for (const [, session] of this.sessions.entries()) {
            if (session.isActive) {
                activeSessions.push(session);
            }
        }
        return activeSessions;
    }

    cleanupExpiredSessions(maxAgeHours: number = 24): number {
        const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
        let cleanedCount = 0;

        for (const [sessionId, session] of this.sessions.entries()) {
            if (session.lastActive < cutoff) {
                this.sessions.delete(sessionId);
                this.sessionMetadata.delete(sessionId);
                cleanedCount++;
            }
        }

        return cleanedCount;
    }

    getSessionAnalytics(): SessionAnalytics {
        const analytics: SessionAnalytics = {
            totalSessions: this.sessions.size,
            activeSessions: 0,
            averageSessionDuration: 0,
            sessionsByTenant: new Map(),
            sessionsByUser: new Map(),
        };

        let totalDuration = 0;
        let activeCount = 0;

        for (const [, session] of this.sessions.entries()) {
            if (session.isActive) {
                activeCount++;
            }

            // Calculate session duration
            const duration = session.lastActive.getTime() - session.createdAt.getTime();
            totalDuration += duration;

            // Count by tenant
            if (session.tenantId) {
                const tenantCount = analytics.sessionsByTenant.get(session.tenantId) || 0;
                analytics.sessionsByTenant.set(session.tenantId, tenantCount + 1);
            }

            // Count by user
            const userCount = analytics.sessionsByUser.get(session.userId) || 0;
            analytics.sessionsByUser.set(session.userId, userCount + 1);
        }

        analytics.activeSessions = activeCount;
        analytics.averageSessionDuration = this.sessions.size > 0 ? totalDuration / this.sessions.size : 0;

        return analytics;
    }

    getSessionCount(): { total: number; active: number; inactive: number } {
        let active = 0;
        let inactive = 0;

        for (const [, session] of this.sessions.entries()) {
            if (session.isActive) {
                active++;
            } else {
                inactive++;
            }
        }

        return {
            total: this.sessions.size,
            active,
            inactive,
        };
    }

    clearAllSessions(): number {
        const count = this.sessions.size;
        this.sessions.clear();
        this.sessionMetadata.clear();
        return count;
    }

    // Utility method to check if a session is valid and not expired
    isSessionValid(sessionId: string, maxAgeHours: number = 24): boolean {
        const session = this.sessions.get(sessionId);
        if (!session || !session.isActive) {
            return false;
        }

        const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
        return session.lastActive >= cutoff;
    }
}
