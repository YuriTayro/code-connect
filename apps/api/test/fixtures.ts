import { TokenService } from '@nestjs/authentication';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Database } from '../src/db/database.js';
import { posts, users } from '../src/db/schema.js';

export async function createApp(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<INestApplication<App>> {
  const builder = configure(
    Test.createTestingModule({ imports: [AppModule] }),
  );
  const module = await builder.compile();
  const app = module.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

/** Inserted directly: signing up over HTTP would hash a password every time. */
export async function createUser(
  app: INestApplication,
  db: Database,
  name = 'Ana Souza',
): Promise<{ id: string; token: string }> {
  const email = `${crypto.randomUUID()}@x.com`;
  const [{ id }] = await db
    .insert(users)
    .values({ name, email, passwordHash: 'x' })
    .returning({ id: users.id });
  const { accessToken } = await app.get(TokenService).issue(id);
  return { id, token: accessToken };
}

export async function insertPost(
  db: Database,
  authorId: string,
  overrides: Partial<typeof posts.$inferInsert> = {},
): Promise<string> {
  const [{ id }] = await db
    .insert(posts)
    .values({ authorId, title: 'Post', description: 'Texto', ...overrides })
    .returning({ id: posts.id });
  return id;
}
