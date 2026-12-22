import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { isUUID } from 'class-validator';
import { DrizzleQueryError, eq } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { users } from '../db/schema.js';
import type { User } from './user.js';

const UNIQUE_VIOLATION = '23505';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Drizzle's error message lists the query values (emails, password hashes),
 * which would end up in the logs. Only the driver error underneath is kept.
 */
function driverError(error: unknown): never {
  throw error instanceof DrizzleQueryError ? error.cause : error;
}

@Injectable()
export class UsersService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<User> {
    try {
      const [user] = await this.db
        .insert(users)
        .values({ ...input, email: normalizeEmail(input.email) })
        .returning()
        .catch(driverError);
      return user;
    } catch (error) {
      // The constraint, not a prior lookup, so concurrent signups can't both win.
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizeEmail(email)))
      .catch(driverError);
    return user;
  }

  async findById(id: string): Promise<User | undefined> {
    // Postgres raises an error, not an empty result, for a malformed uuid.
    if (!isUUID(id)) {
      return undefined;
    }
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .catch(driverError);
    return user;
  }
}
