import { TokenService } from '@nestjs/authentication';
import { sql } from 'drizzle-orm';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { createTestDatabase, truncateUsers } from './database.js';
import { configureApp } from './../src/app.setup.js';

const validBody = {
  name: 'Ana',
  email: 'ana@x.com',
  password: 'correct-horse',
};

describe('Users (e2e)', () => {
  const db = createTestDatabase();
  let app: INestApplication<App>;

  const signup = (body: object) =>
    request(app.getHttpServer()).post('/users').send(body);

  const login = async (email: string, password: string): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/auth/tokens')
      .send({ email, password })
      .expect(200);
    return res.body.accessToken;
  };

  afterAll(async () => {
    await db.$client.end();
  });

  beforeEach(async () => {
    await truncateUsers(db);
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /users', () => {
    it('returns 201, Location and no password or hash', async () => {
      const res = await signup(validBody).expect(201);

      expect(res.headers.location).toBe('/users/me');
      expect(res.body).toMatchObject({
        name: 'Ana',
        email: 'ana@x.com',
        id: expect.any(String),
        createdAt: expect.any(String),
        _links: { self: '/users/me', login: '/auth/tokens' },
      });
      expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    });

    it('returns 409 for a duplicated email in a different case and with spaces', async () => {
      await signup(validBody).expect(201);

      const res = await signup({ ...validBody, email: ' Ana@X.COM ' }).expect(
        409,
      );

      expect(res.headers.location).toBeUndefined();
    });

    it('does not send Location on a validation error', async () => {
      const res = await signup({ ...validBody, email: 'nope' }).expect(400);

      expect(res.headers.location).toBeUndefined();
    });

    it('returns 400 for passwords of 7 and 129 characters', async () => {
      await signup({ ...validBody, password: 'a'.repeat(7) }).expect(400);
      await signup({ ...validBody, password: 'a'.repeat(129) }).expect(400);
    });

    it('accepts passwords of 8 and 128 characters', async () => {
      await signup({ ...validBody, password: 'a'.repeat(8) }).expect(201);
      await signup({
        ...validBody,
        email: 'bia@x.com',
        password: 'a'.repeat(128),
      }).expect(201);
    });

    it('returns 400 when the body has id, passwordHash or role', async () => {
      await signup({ ...validBody, id: 'custom' }).expect(400);
      await signup({ ...validBody, passwordHash: 'x' }).expect(400);
      await signup({ ...validBody, role: 'admin' }).expect(400);
    });

    it('returns 400 for an invalid email or an empty name', async () => {
      await signup({ ...validBody, email: 'not-an-email' }).expect(400);
      await signup({ ...validBody, name: '' }).expect(400);
    });
  });

  describe('database', () => {
    it('returns 400 for a name with a NUL character', async () => {
      await signup({ ...validBody, name: 'A\u0000na' }).expect(400);
    });

    it('survives the database dropping its connections', async () => {
      await signup(validBody).expect(201);

      // What a Postgres restart does to the connections the API holds.
      await db.execute(sql`
        select pg_terminate_backend(pid) from pg_stat_activity
        where datname = current_database() and pid <> pg_backend_pid()
      `);
      await new Promise((resolve) => setTimeout(resolve, 200));

      await signup({ ...validBody, email: 'bia@x.com' }).expect(201);
    });
  });

  describe('GET /users/me', () => {
    it('returns the signed-up user after login', async () => {
      const created = await signup(validBody).expect(201);
      const token = await login('ANA@x.com', 'correct-horse');

      const res = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.id).toBe(created.body.id);
      expect(res.body.email).toBe('ana@x.com');
      expect(res.body._links.self).toBe('/users/me');
      expect(res.headers['cache-control']).toBe('no-store');
      expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    });

    it('returns 401 without a valid Bearer token', async () => {
      await signup(validBody).expect(201);
      const token = await login('ana@x.com', 'correct-horse');
      const server = app.getHttpServer();

      await request(server).get('/users/me').expect(401);
      await request(server)
        .get('/users/me')
        .set('Authorization', 'Basic YW5hOnB3')
        .expect(401);
      await request(server)
        .get('/users/me')
        .set('Authorization', token)
        .expect(401);
      await request(server)
        .get('/users/me')
        .set('Authorization', 'Bearer not.a.jwt')
        .expect(401);
      await request(server)
        .get('/users/me')
        .set('Authorization', `Bearer ${token.slice(0, -3)}abc`)
        .expect(401);
    });

    it('uses the same error body shape for every 401', async () => {
      const server = app.getHttpServer();
      const shape = {
        statusCode: 401,
        message: expect.any(String),
        error: 'Unauthorized',
      };

      const missing = await request(server).get('/users/me').expect(401);
      const malformed = await request(server)
        .get('/users/me')
        .set('Authorization', 'Bearer not.a.jwt')
        .expect(401);

      expect(missing.body).toMatchObject(shape);
      expect(malformed.body).toMatchObject(shape);
    });

    it('returns 401 for a valid token of a user that does not exist', async () => {
      const { accessToken } = await app
        .get(TokenService)
        .issue('00000000-0000-0000-0000-000000000000');

      await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);
    });
  });
});
