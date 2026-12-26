import { DrizzleQueryError } from 'drizzle-orm';

/**
 * Drizzle's error message lists the query values (emails, password hashes),
 * which would end up in the logs. Only the driver error underneath is kept.
 */
export function driverError(error: unknown): never {
  throw error instanceof DrizzleQueryError ? error.cause : error;
}
