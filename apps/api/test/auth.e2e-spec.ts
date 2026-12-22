import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { createTestDatabase, truncateUsers } from './database.js';
import { configureApp } from './../src/app.setup.js';
import { AuthService } from './../src/auth/auth.service.js';
import { UsersService } from './../src/users/users.service.js';

async function createApp(): Promise<INestApplication<App>> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleFixture.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

describe('Auth (e2e)', () => {
  const db = createTestDatabase();
  let app: INestApplication<App>;

  afterAll(async () => {
    await db.$client.end();
  });

  beforeEach(async () => {
    await truncateUsers(db);
    app = await createApp();
    const auth = app.get(AuthService);
    await app.get(UsersService).create({
      name: 'Ana',
      email: 'ana@x.com',
      passwordHash: await auth.hashPassword('correct-horse'),
    });
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it('POST /auth/tokens returns 200 with an access token and no-store', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/tokens')
      .send({ email: 'Ana@X.com', password: 'correct-horse' })
      .expect(200);

    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.expiresIn).toBe(900);
    expect(res.body._links.me).toBe('/users/me');
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('accepts an email with surrounding spaces and other case', async () => {
    await request(app.getHttpServer())
      .post('/auth/tokens')
      .send({ email: ' ANA@x.com ', password: 'correct-horse' })
      .expect(200);
  });

  it('returns 401 Invalid credentials for a wrong password', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/tokens')
      .send({ email: 'ana@x.com', password: 'wrong-password' })
      .expect(401);

    expect(res.body.message).toBe('Invalid credentials');
  });

  it('returns the same 401 for an unknown email', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/tokens')
      .send({ email: 'nobody@x.com', password: 'correct-horse' })
      .expect(401);

    expect(res.body.message).toBe('Invalid credentials');
  });

  it('returns 400 for a missing or invalid body', async () => {
    await request(app.getHttpServer()).post('/auth/tokens').send({}).expect(400);
    await request(app.getHttpServer())
      .post('/auth/tokens')
      .send({ email: 'not-an-email', password: 'correct-horse' })
      .expect(400);
  });

  it('keeps GET / public (200)', async () => {
    await request(app.getHttpServer()).get('/').expect(200);
  });

  it('boots with NODE_ENV=production using the in-memory token store', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const prodApp = await createApp();
    await prodApp.close();
  });

  it('fails to boot without a long enough JWT_SECRET', async () => {
    vi.stubEnv('JWT_SECRET', 'too-short');

    await expect(createApp()).rejects.toThrow(/JWT_SECRET/);
  });
});
