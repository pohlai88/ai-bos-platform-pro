// Central configuration management for AI-BOS

export interface AppConfig {
    environment: 'development' | 'staging' | 'production';
    port: number;
    database: {
        url: string;
        maxConnections: number;
    };
    auth: {
        jwtSecret: string;
        refreshTokenSecret: string;
        tokenExpiry: number;
    };
    ai: {
        openaiApiKey?: string;
        ollamaBaseUrl: string;
        defaultModel: string;
    };
    telemetry: {
        enabled: boolean;
        endpoint?: string;
    };
    security: {
        corsOrigin: string;
        rateLimitWindow: number;
        rateLimitMax: number;
    };
}

export class ConfigManager {
    private config: AppConfig;

    constructor() {
        this.config = this.loadConfig();
    }

    private loadConfig(): AppConfig {
        return {
            environment: (process.env['NODE_ENV'] as AppConfig['environment']) ?? 'development',
            port: parseInt(process.env['PORT'] ?? '3000', 10),
            database: {
                url: process.env['DATABASE_URL'] ?? 'postgresql://localhost:5432/aibos',
                maxConnections: parseInt(process.env['DB_MAX_CONNECTIONS'] ?? '10', 10)
            },
            auth: {
                jwtSecret: process.env['JWT_SECRET'] ?? 'default-secret-change-in-production',
                refreshTokenSecret: process.env['REFRESH_TOKEN_SECRET'] ?? 'default-refresh-secret',
                tokenExpiry: parseInt(process.env['TOKEN_EXPIRY'] ?? '3600', 10)
            },
            ai: {
                ...(process.env['OPENAI_API_KEY'] && { openaiApiKey: process.env['OPENAI_API_KEY'] }),
                ollamaBaseUrl: process.env['OLLAMA_BASE_URL'] ?? 'http://localhost:11434',
                defaultModel: process.env['DEFAULT_AI_MODEL'] ?? 'llama2'
            },
            telemetry: {
                enabled: process.env['TELEMETRY_ENABLED'] === 'true',
                ...(process.env['TELEMETRY_ENDPOINT'] && { endpoint: process.env['TELEMETRY_ENDPOINT'] })
            },
            security: {
                corsOrigin: process.env['CORS_ORIGIN'] ?? 'http://localhost:3000',
                rateLimitWindow: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] ?? '900000', 10),
                rateLimitMax: parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] ?? '100', 10)
            }
        };
    }

    get(): AppConfig {
        return this.config;
    }

    getFeatureFlag(flag: string): boolean {
        // TODO: Implement feature flag system
        return process.env[`FEATURE_${flag.toUpperCase()}`] === 'true';
    }

    isDevelopment(): boolean {
        return this.config.environment === 'development';
    }

    isProduction(): boolean {
        return this.config.environment === 'production';
    }

    reload(): void {
        this.config = this.loadConfig();
    }
}

export const config = new ConfigManager();
export default config;
