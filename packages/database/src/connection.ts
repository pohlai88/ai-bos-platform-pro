import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { z } from 'zod';
import { HttpError } from '@ai-bos/shared-infrastructure';

/**
 * Database configuration schema
 */
const DatabaseConfigSchema = z.object({
  url: z.string().url(),
  maxConnections: z.number().positive().default(10),
  idleTimeout: z.number().positive().default(30),
  connectionTimeout: z.number().positive().default(10),
  ssl: z.boolean().default(false),
});

export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;

/**
 * Database connection manager
 */
export class DatabaseConnection {
  private static instance: DatabaseConnection;
  private client: postgres.Sql | null = null;
  private db: ReturnType<typeof drizzle> | null = null;
  private config: DatabaseConfig;

  private constructor(config: DatabaseConfig) {
    this.config = DatabaseConfigSchema.parse(config);
  }

  /**
   * Get singleton instance
   */
  public static getInstance(config?: DatabaseConfig): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      if (!config) {
        throw new Error('Database configuration is required for first initialization');
      }
      DatabaseConnection.instance = new DatabaseConnection(config);
    }
    return DatabaseConnection.instance;
  }

  /**
   * Initialize database connection
   */
  public async connect(): Promise<void> {
    try {
      if (this.client) {
        return; // Already connected
      }

      // Create postgres client
      this.client = postgres(this.config.url, {
        max: this.config.maxConnections,
        idle_timeout: this.config.idleTimeout,
        connect_timeout: this.config.connectionTimeout,
        ssl: this.config.ssl,
        onnotice: () => {}, // Suppress notices
      });

      // Create drizzle instance
      this.db = drizzle(this.client);

      // Test connection
      await this.client`SELECT 1`;

      console.log('✅ Database connection established');
    } catch (error) {
      console.error('❌ Database connection failed:', error);
      throw HttpError.internalServerError('Database connection failed', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Get database instance
   */
  public getDatabase() {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  /**
   * Get raw postgres client
   */
  public getClient() {
    if (!this.client) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.client;
  }

  /**
   * Close database connection
   */
  public async disconnect(): Promise<void> {
    try {
      if (this.client) {
        await this.client.end();
        this.client = null;
        this.db = null;
        console.log('✅ Database connection closed');
      }
    } catch (error) {
      console.error('❌ Error closing database connection:', error);
      throw HttpError.internalServerError('Failed to close database connection', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Check if database is connected
   */
  public isConnected(): boolean {
    return this.client !== null && this.db !== null;
  }

  /**
   * Health check
   */
  public async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; error?: string }> {
    try {
      if (!this.client) {
        return { status: 'unhealthy', error: 'Not connected' };
      }

      await this.client`SELECT 1`;
      return { status: 'healthy' };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Get connection info
   */
  public getConnectionInfo() {
    return {
      connected: this.isConnected(),
      config: {
        maxConnections: this.config.maxConnections,
        idleTimeout: this.config.idleTimeout,
        connectionTimeout: this.config.connectionTimeout,
        ssl: this.config.ssl,
      },
    };
  }
}

/**
 * Create database connection from environment variables
 */
export function createDatabaseConnection(): DatabaseConnection {
  const config: DatabaseConfig = {
    url: process.env['DATABASE_URL'] || 'postgresql://localhost:5432/aibos',
    maxConnections: parseInt(process.env['DB_MAX_CONNECTIONS'] || '10', 10),
    idleTimeout: parseInt(process.env['DB_IDLE_TIMEOUT'] || '30', 10),
    connectionTimeout: parseInt(process.env['DB_CONNECTION_TIMEOUT'] || '10', 10),
    ssl: process.env['DB_SSL'] === 'true',
  };

  return DatabaseConnection.getInstance(config);
}

/**
 * Get database instance (convenience function)
 */
export function getDatabase() {
  const connection = createDatabaseConnection();
  return connection.getDatabase();
}

/**
 * Get database client (convenience function)
 */
export function getClient() {
  const connection = createDatabaseConnection();
  return connection.getClient();
}
