import { eq, and, desc, asc, like, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { HttpError } from '@ai-bos/shared-infrastructure';
import { getDatabase } from '../connection';
import { users, insertUserSchema, selectUserSchema, updateUserSchema } from '../schema/users';
import type { User, NewUser, UpdateUser } from '../schema/users';

/**
 * Users repository
 */
export class UsersRepository {
  private db = getDatabase();

  /**
   * Create a new user
   */
  async create(userData: NewUser): Promise<User> {
    try {
      // Validate input
      const validatedData = insertUserSchema.parse(userData);

      // Check if user already exists
      const existingUser = await this.db
        .select()
        .from(users)
        .where(eq(users.email, validatedData.email))
        .limit(1);

      if (existingUser.length > 0) {
        throw HttpError.conflict('User with this email already exists');
      }

      // Insert user
      const [newUser] = await this.db.insert(users).values(validatedData).returning();

      return selectUserSchema.parse(newUser);
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to create user', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Get user by ID
   */
  async getById(id: string): Promise<User | null> {
    try {
      const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);

      return user ? selectUserSchema.parse(user) : null;
    } catch (error) {
      throw HttpError.internalServerError('Failed to get user', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Get user by email
   */
  async getByEmail(email: string): Promise<User | null> {
    try {
      const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);

      return user ? selectUserSchema.parse(user) : null;
    } catch (error) {
      throw HttpError.internalServerError('Failed to get user by email', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Get users by tenant ID
   */
  async getByTenantId(
    tenantId: string,
    options?: {
      limit?: number;
      offset?: number;
      role?: string;
      isActive?: boolean;
    }
  ): Promise<User[]> {
    try {
      const conditions = [eq(users.tenantId, tenantId)];

      if (options?.role) {
        conditions.push(eq(users.role, options.role));
      }

      if (options?.isActive !== undefined) {
        conditions.push(eq(users.isActive, options.isActive));
      }

      let query = this.db
        .select()
        .from(users)
        .where(and(...conditions))
        .orderBy(desc(users.createdAt));

      if (options?.limit) {
        query = query.limit(options.limit);
      }

      if (options?.offset) {
        query = query.offset(options.offset);
      }

      const results = await query;
      return results.map((user) => selectUserSchema.parse(user));
    } catch (error) {
      throw HttpError.internalServerError('Failed to get users by tenant', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Update user
   */
  async update(id: string, userData: UpdateUser): Promise<User> {
    try {
      // Validate input
      const validatedData = updateUserSchema.parse(userData);

      // Check if user exists
      const existingUser = await this.getById(id);
      if (!existingUser) {
        throw HttpError.notFound('User not found');
      }

      // Update user
      const [updatedUser] = await this.db
        .update(users)
        .set({
          ...validatedData,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      return selectUserSchema.parse(updatedUser);
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to update user', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Delete user
   */
  async delete(id: string): Promise<void> {
    try {
      // Check if user exists
      const existingUser = await this.getById(id);
      if (!existingUser) {
        throw HttpError.notFound('User not found');
      }

      // Soft delete by setting isActive to false
      await this.db
        .update(users)
        .set({
          isActive: false,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id));
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      throw HttpError.internalServerError('Failed to delete user', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Update user last login
   */
  async updateLastLogin(id: string): Promise<void> {
    try {
      await this.db
        .update(users)
        .set({
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, id));
    } catch (error) {
      throw HttpError.internalServerError('Failed to update last login', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Verify user email
   */
  async verifyEmail(id: string): Promise<User> {
    try {
      const [updatedUser] = await this.db
        .update(users)
        .set({
          emailVerified: true,
          emailVerifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      return selectUserSchema.parse(updatedUser);
    } catch (error) {
      throw HttpError.internalServerError('Failed to verify email', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Search users
   */
  async search(
    tenantId: string,
    query: string,
    options?: {
      limit?: number;
      offset?: number;
      role?: string;
    }
  ): Promise<User[]> {
    try {
      const conditions = [
        eq(users.tenantId, tenantId),
        eq(users.isActive, true),
        like(users.name, `%${query}%`),
      ];

      if (options?.role) {
        conditions.push(eq(users.role, options.role));
      }

      let dbQuery = this.db
        .select()
        .from(users)
        .where(and(...conditions))
        .orderBy(asc(users.name));

      if (options?.limit) {
        dbQuery = dbQuery.limit(options.limit);
      }

      if (options?.offset) {
        dbQuery = dbQuery.offset(options.offset);
      }

      const results = await dbQuery;
      return results.map((user) => selectUserSchema.parse(user));
    } catch (error) {
      throw HttpError.internalServerError('Failed to search users', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Get user count by tenant
   */
  async getCountByTenant(
    tenantId: string,
    options?: {
      role?: string;
      isActive?: boolean;
    }
  ): Promise<number> {
    try {
      const conditions = [eq(users.tenantId, tenantId)];

      if (options?.role) {
        conditions.push(eq(users.role, options.role));
      }

      if (options?.isActive !== undefined) {
        conditions.push(eq(users.isActive, options.isActive));
      }

      const result = await this.db
        .select({ count: users.id })
        .from(users)
        .where(and(...conditions));

      return result.length;
    } catch (error) {
      throw HttpError.internalServerError('Failed to get user count', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Get users by IDs
   */
  async getByIds(ids: string[]): Promise<User[]> {
    try {
      if (ids.length === 0) {
        return [];
      }

      const results = await this.db.select().from(users).where(inArray(users.id, ids));

      return results.map((user) => selectUserSchema.parse(user));
    } catch (error) {
      throw HttpError.internalServerError('Failed to get users by IDs', {
        originalError: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
