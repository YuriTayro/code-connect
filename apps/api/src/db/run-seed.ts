import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { createDatabase } from './create-database.js';
import { seed } from './seed.js';

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const db = createDatabase(process.env.DATABASE_URL!);
try {
  await seed(app, db);
  console.log('Seed applied.');
} finally {
  await db.$client.end();
  await app.close();
}
