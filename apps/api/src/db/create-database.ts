import { Logger } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';

export function createDatabase(url: string) {
  const db = drizzle(url);
  // The pool emits `error` when an idle connection drops (e.g. Postgres
  // restarts). Without a listener, Node ends the process.
  db.$client.on('error', (error) => {
    new Logger('Database').warn(`Idle connection lost: ${error.message}`);
  });
  return db;
}
