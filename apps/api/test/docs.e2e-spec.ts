import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('OpenAPI docs (e2e)', () => {
  let app: INestApplication<App>;
  let doc: any;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();
    doc = (await request(app.getHttpServer()).get('/docs-json').expect(200))
      .body;
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the Swagger UI publicly', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);
  });

  it('lists POST /users, POST /auth/tokens and GET /users/me', () => {
    expect(doc.paths['/users'].post).toBeDefined();
    expect(doc.paths['/auth/tokens'].post).toBeDefined();
    expect(doc.paths['/users/me'].get).toBeDefined();
  });

  it('declares bearer security on GET /users/me only', () => {
    expect(doc.components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(doc.paths['/users/me'].get.security).toEqual([{ bearer: [] }]);
    expect(doc.paths['/users'].post.security).toBeUndefined();
    expect(doc.paths['/auth/tokens'].post.security).toBeUndefined();
  });

  it('documents the post endpoints, with bearer security on writes', () => {
    expect(doc.paths['/posts'].post.security).toEqual([{ bearer: [] }]);
    expect(doc.paths['/posts'].get.security).toBeUndefined();
    expect(doc.paths['/posts/{id}/likes/me'].put.security).toEqual([{ bearer: [] }]);
    expect(doc.paths['/posts/{id}/comments'].post.security).toEqual([{ bearer: [] }]);
    expect(doc.paths['/tags'].get).toBeDefined();
  });

  it('documents the upload errors and describes the whole API', () => {
    expect(Object.keys(doc.paths['/posts'].post.responses)).toEqual(
      expect.arrayContaining(['201', '400', '401', '413', '415']),
    );
    expect(doc.info.description).toMatch(/posts/i);
  });

  it('documents the request bodies', () => {
    const schemas = doc.components.schemas;

    expect(Object.keys(schemas.CreateUserDto.properties)).toEqual([
      'name',
      'email',
      'password',
    ]);
    expect(schemas.CreateUserDto.required).toEqual([
      'name',
      'email',
      'password',
    ]);
    expect(Object.keys(schemas.LoginDto.properties)).toEqual([
      'email',
      'password',
    ]);
  });

  it('documents the response bodies without password or hash', () => {
    const schemas = doc.components.schemas;

    expect(Object.keys(schemas.UserResponseDto.properties)).toEqual(
      expect.arrayContaining(['id', 'name', 'email', 'createdAt', '_links']),
    );
    expect(JSON.stringify(schemas.UserResponseDto)).not.toMatch(
      /password|hash/i,
    );
    expect(Object.keys(schemas.TokenResponseDto.properties)).toEqual(
      expect.arrayContaining(['accessToken', 'refreshToken', 'expiresIn']),
    );
  });

  it('documents the error responses', () => {
    expect(Object.keys(doc.paths['/users'].post.responses)).toEqual(
      expect.arrayContaining(['201', '400', '409']),
    );
    expect(Object.keys(doc.paths['/auth/tokens'].post.responses)).toEqual(
      expect.arrayContaining(['200', '400', '401']),
    );
    expect(Object.keys(doc.paths['/users/me'].get.responses)).toEqual(
      expect.arrayContaining(['200', '401']),
    );
  });
});
