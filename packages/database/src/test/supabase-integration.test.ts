import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { DatabaseConnection } from '../connection';
import { UsersRepository } from '../repositories/users';
import { z } from 'zod';

// Live Supabase integration tests
describe('Supabase Integration Tests', () => {
  let dbConnection: DatabaseConnection;
  let usersRepo: UsersRepository;

  beforeAll(async () => {
    // Connect to live Supabase database
    const config = {
      host: process.env.SUPABASE_DB_HOST || 'localhost',
      port: parseInt(process.env.SUPABASE_DB_PORT || '5432'),
      database: process.env.SUPABASE_DB_NAME || 'postgres',
      username: process.env.SUPABASE_DB_USER || 'postgres',
      password: process.env.SUPABASE_DB_PASSWORD || 'password',
      ssl: process.env.NODE_ENV === 'production',
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };

    dbConnection = DatabaseConnection.getInstance(config);
    await dbConnection.connect();

    usersRepo = new UsersRepository();
  });

  afterAll(async () => {
    await dbConnection.disconnect();
  });

  beforeEach(async () => {
    // Clean up test data before each test
    const db = dbConnection.getDatabase();
    await db.delete('users').where('email', 'like', '%test%');
  });

  describe('Database Connection', () => {
    it('should connect to live Supabase database', async () => {
      const healthCheck = await dbConnection.healthCheck();
      expect(healthCheck.status).toBe('healthy');
    });

    it('should get connection info', () => {
      const info = dbConnection.getConnectionInfo();
      expect(info).toBeDefined();
      expect(info.host).toBeDefined();
      expect(info.database).toBeDefined();
    });
  });

  describe('Users Repository - Live Database', () => {
    it('should create user in live database', async () => {
      const testUser = {
        email: 'test-user@example.com',
        passwordHash: 'hashed-password',
        name: 'Test User',
        role: 'user',
        tenantId: 'test-tenant-1',
        isActive: true,
        emailVerified: false,
      };

      const createdUser = await usersRepo.create(testUser);

      expect(createdUser).toBeDefined();
      expect(createdUser.email).toBe(testUser.email);
      expect(createdUser.name).toBe(testUser.name);
      expect(createdUser.id).toBeDefined();
      expect(createdUser.createdAt).toBeDefined();
    });

    it('should retrieve user from live database', async () => {
      // First create a user
      const testUser = {
        email: 'test-retrieve@example.com',
        passwordHash: 'hashed-password',
        name: 'Test Retrieve User',
        role: 'user',
        tenantId: 'test-tenant-1',
        isActive: true,
        emailVerified: false,
      };

      const createdUser = await usersRepo.create(testUser);

      // Then retrieve it
      const retrievedUser = await usersRepo.getById(createdUser.id);

      expect(retrievedUser).toBeDefined();
      expect(retrievedUser?.email).toBe(testUser.email);
      expect(retrievedUser?.name).toBe(testUser.name);
    });

    it('should update user in live database', async () => {
      // First create a user
      const testUser = {
        email: 'test-update@example.com',
        passwordHash: 'hashed-password',
        name: 'Test Update User',
        role: 'user',
        tenantId: 'test-tenant-1',
        isActive: true,
        emailVerified: false,
      };

      const createdUser = await usersRepo.create(testUser);

      // Then update it
      const updatedUser = await usersRepo.update(createdUser.id, {
        name: 'Updated Test User',
        role: 'admin',
      });

      expect(updatedUser.name).toBe('Updated Test User');
      expect(updatedUser.role).toBe('admin');
      expect(updatedUser.email).toBe(testUser.email); // Should remain unchanged
    });

    it('should search users in live database', async () => {
      // Create multiple test users
      const testUsers = [
        {
          email: 'test-search1@example.com',
          passwordHash: 'hashed-password',
          name: 'Search Test User 1',
          role: 'user',
          tenantId: 'test-tenant-1',
          isActive: true,
          emailVerified: false,
        },
        {
          email: 'test-search2@example.com',
          passwordHash: 'hashed-password',
          name: 'Search Test User 2',
          role: 'admin',
          tenantId: 'test-tenant-1',
          isActive: true,
          emailVerified: false,
        },
      ];

      await Promise.all(testUsers.map((user) => usersRepo.create(user)));

      // Search for users
      const searchResults = await usersRepo.search('test-tenant-1', 'Search Test');

      expect(searchResults.length).toBeGreaterThanOrEqual(2);
      expect(searchResults.some((user) => user.name.includes('Search Test'))).toBe(true);
    });

    it('should get user count by tenant', async () => {
      // Create test users
      const testUsers = [
        {
          email: 'test-count1@example.com',
          passwordHash: 'hashed-password',
          name: 'Count Test User 1',
          role: 'user',
          tenantId: 'test-tenant-2',
          isActive: true,
          emailVerified: false,
        },
        {
          email: 'test-count2@example.com',
          passwordHash: 'hashed-password',
          name: 'Count Test User 2',
          role: 'user',
          tenantId: 'test-tenant-2',
          isActive: true,
          emailVerified: false,
        },
      ];

      await Promise.all(testUsers.map((user) => usersRepo.create(user)));

      // Get count
      const count = await usersRepo.getCountByTenant('test-tenant-2');
      expect(count).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Schema Validation - Live Database', () => {
    it('should validate user schema against live database', async () => {
      const testUser = {
        email: 'test-schema@example.com',
        passwordHash: 'hashed-password',
        name: 'Schema Test User',
        role: 'user',
        tenantId: 'test-tenant-1',
        isActive: true,
        emailVerified: false,
      };

      const createdUser = await usersRepo.create(testUser);

      // Validate the returned user matches our schema
      const UserSchema = z.object({
        id: z.string().uuid(),
        email: z.string().email(),
        name: z.string(),
        role: z.enum(['admin', 'user', 'viewer']),
        tenantId: z.string().uuid(),
        isActive: z.boolean(),
        emailVerified: z.boolean(),
        createdAt: z.string().datetime(),
        updatedAt: z.string().datetime(),
      });

      const validationResult = UserSchema.safeParse(createdUser);
      expect(validationResult.success).toBe(true);
    });
  });

  describe('Error Handling - Live Database', () => {
    it('should handle duplicate email constraint', async () => {
      const testUser = {
        email: 'test-duplicate@example.com',
        passwordHash: 'hashed-password',
        name: 'Duplicate Test User',
        role: 'user',
        tenantId: 'test-tenant-1',
        isActive: true,
        emailVerified: false,
      };

      // Create first user
      await usersRepo.create(testUser);

      // Try to create duplicate
      await expect(usersRepo.create(testUser)).rejects.toThrow();
    });

    it('should handle invalid UUID format', async () => {
      await expect(usersRepo.getById('invalid-uuid')).rejects.toThrow();
    });
  });
});
