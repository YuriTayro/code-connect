import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { TEST_DATABASE_URL } from './database.js';

/** Creates the test database if it is missing and applies the migrations. */
export default async function setup(): Promise<void> {
  const url = new URL(TEST_DATABASE_URL);
  const name = url.pathname.slice(1);
  url.pathname = '/postgres';

  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  const found = await admin.query(
    'select 1 from pg_database where datname = $1',
    [name],
  );
  if (!found.rowCount) {
    await admin.query(`create database ${admin.escapeIdentifier(name)}`);
  }
  await admin.end();

  const db = drizzle(TEST_DATABASE_URL);
  await migrate(db, { migrationsFolder: './drizzle' });
  await db.$client.end();
}
