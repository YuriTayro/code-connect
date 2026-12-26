import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Database } from '../src/db/database.js';

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://code_connect:code_connect@localhost:5434/code_connect_test';

export function createTestDatabase() {
  return drizzle(TEST_DATABASE_URL);
}

export async function truncateUsers(db: Database): Promise<void> {
  // Never wipe a database that is not a test one.
  if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a database ending in _test');
  }
  await db.execute(sql`truncate table users cascade`);
}
