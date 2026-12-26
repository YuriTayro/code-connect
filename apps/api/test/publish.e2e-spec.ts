import { INestApplication } from '@nestjs/common';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PostsService } from '../src/posts/posts.service.js';
import { createTestDatabase, truncateUsers } from './database.js';
import { createApp, createUser, insertPost } from './fixtures.js';

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const MAX = 2 * 1024 * 1024;

describe('Publishing posts (e2e)', () => {
  const db = createTestDatabase();
  const disk = new InMemoryDisk();
  let app: INestApplication<App>;
  let user: { id: string; token: string };

  const server = () => request(app.getHttpServer());
  const publish = (fields: Record<string, string | string[]> = {}) => {
    const req = server().post('/posts').set('Authorization', `Bearer ${user.token}`);
    for (const [name, value] of Object.entries({
      title: 'Meu projeto',
      description: 'Uma descrição',
      ...fields,
    })) {
      for (const item of [value].flat()) req.field(name, item);
    }
    return req;
  };
  const png = (req: request.Test, data = PNG) =>
    req.attach('thumbnail', data, { filename: 'a.png', contentType: 'image/png' });
  const total = async () => (await server().get('/posts').expect(200)).body.meta.total;

  beforeAll(async () => {
    app = await createApp((builder) =>
      builder
        .overrideProvider(STORAGE_MODULE_OPTIONS)
        .useValue({ default: 'thumbnails', disks: { thumbnails: disk } }),
    );
  });

  beforeEach(async () => {
    disk.clear();
    await truncateUsers(db);
    user = await createUser(app, db);
  });

  afterAll(async () => {
    await app.close();
    await db.$client.end();
  });

  it('does not let a visitor publish, and stores nothing', async () => {
    await png(server().post('/posts').field('title', 't').field('description', 'd')).expect(401);

    expect(disk.keys()).toEqual([]);
    expect(await total()).toBe(0);
  });

  it('publishes without an image', async () => {
    const res = await publish({ code: 'const a = 1', tags: 'React' }).expect(201);

    expect(res.headers.location).toBe(`/posts/${res.body.id}`);
    expect(res.body).toMatchObject({
      title: 'Meu projeto',
      code: 'const a = 1',
      tags: ['React'],
      thumbnailUrl: null,
      likesCount: 0,
      author: { handle: 'ana.souza' },
    });
    await server().get(`/posts/${res.body.id}/thumbnail`).expect(404);
  });

  it('counts and stores a line break of a form as one character', async () => {
    const line = `${'x'.repeat(9)}\r\n`;
    const res = await publish({
      description: `${line.repeat(199)}${'y'.repeat(10)}`,
    }).expect(201);

    expect(res.body.description).not.toContain('\r');
    expect(res.body.description).toHaveLength(2000);
  });

  it('publishes with an image and serves it to anyone', async () => {
    const res = await png(publish({ tags: ['a', 'b'] })).expect(201);

    expect(res.body.thumbnailUrl).toBe(`/posts/${res.body.id}/thumbnail`);
    const image = await server().get(res.body.thumbnailUrl).expect(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['cache-control']).toContain('immutable');
    expect(image.body).toEqual(PNG);
  });

  it('judges the file by its content, not by the declared type', async () => {
    const res = await png(publish(), Buffer.from('<html></html>')).expect(415);

    expect(res.body).toMatchObject({ statusCode: 415, message: expect.anything(), error: 'Unsupported Media Type' });
    expect(disk.keys()).toEqual([]);
  });

  it('refuses an image over 2 MiB', async () => {
    const res = await png(publish(), Buffer.concat([PNG, Buffer.alloc(MAX - PNG.length + 1)])).expect(413);

    expect(res.body).toMatchObject({ statusCode: 413, error: 'Payload Too Large' });
    expect(disk.keys()).toEqual([]);
  });

  it.each([
    ['an empty title', { title: '   ' }],
    ['a long title', { title: 'x'.repeat(121) }],
    ['a long description', { description: 'x'.repeat(2001) }],
    ['six tags', { tags: ['1', '2', '3', '4', '5', '6'] }],
    ['tags differing only in case', { tags: ['React', 'react'] }],
    ['a long tag', { tags: 'x'.repeat(31) }],
    ['code over 20000 characters', { code: 'x'.repeat(20_001) }],
    ['a NUL character', { description: 'a\0b' }],
    ['an unknown field', { authorId: 'x' }],
  ])('rejects %s and keeps no file behind', async (_, fields) => {
    await png(publish(fields as Record<string, string>)).expect(400);

    expect(disk.keys()).toEqual([]);
    expect(await total()).toBe(0);
  });

  it('keeps the image of a post that was saved, even if the response fails', async () => {
    const read = vi
      .spyOn(app.get(PostsService), 'findOne')
      .mockRejectedValueOnce(new Error('connection lost'));

    await png(publish()).expect(500);
    read.mockRestore();

    const { data } = (await server().get('/posts').expect(200)).body;
    await server().get(data[0].thumbnailUrl).expect(200);
  });

  it('answers 404 when the stored image is gone', async () => {
    const id = await insertPost(db, user.id, { thumbnailKey: 'missing.png' });

    await server().get(`/posts/${id}/thumbnail`).expect(404);
  });
});
