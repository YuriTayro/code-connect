import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestDatabase, truncateUsers } from './database.js';
import { createApp, createUser, insertPost } from './fixtures.js';

const MISSING = '00000000-0000-4000-8000-000000000000';

describe('Likes and comments (e2e)', () => {
  const db = createTestDatabase();
  let app: INestApplication<App>;
  let token: string;
  let postId: string;
  let otherPostId: string;

  const server = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const like = (id = postId) => server().put(`/posts/${id}/likes/me`).set(auth());
  const comment = (body: object, id = postId) =>
    server().post(`/posts/${id}/comments`).set(auth()).send(body);
  const read = async () => (await server().get(`/posts/${postId}`).expect(200)).body;
  const thread = async (query = '') =>
    (await server().get(`/posts/${postId}/comments${query}`).expect(200)).body;

  beforeAll(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    await truncateUsers(db);
    const ana = await createUser(app, db);
    token = ana.token;
    postId = await insertPost(db, ana.id);
    otherPostId = await insertPost(db, ana.id);
  });

  afterAll(async () => {
    await app.close();
    await db.$client.end();
  });

  it('does not let a visitor like, unlike or comment', async () => {
    await server().put(`/posts/${postId}/likes/me`).expect(401);
    await server().delete(`/posts/${postId}/likes/me`).expect(401);
    await server().post(`/posts/${postId}/comments`).send({ body: 'oi' }).expect(401);
    expect((await read()).likesCount).toBe(0);
  });

  it('counts a like once however many times it is sent', async () => {
    await like().expect(204);
    await like().expect(204);
    await Promise.all([like().expect(204), like().expect(204)]);

    expect((await read()).likesCount).toBe(1);
  });

  it('unlikes idempotently', async () => {
    await like().expect(204);
    await server().delete(`/posts/${postId}/likes/me`).set(auth()).expect(204);
    await server().delete(`/posts/${postId}/likes/me`).set(auth()).expect(204);

    expect((await read()).likesCount).toBe(0);
  });

  it('answers 404 for a post that does not exist', async () => {
    for (const id of [MISSING, 'abc']) {
      await like(id).expect(404);
      await server().delete(`/posts/${id}/likes/me`).set(auth()).expect(404);
      await comment({ body: 'oi' }, id).expect(404);
      await server().get(`/posts/${id}/comments`).expect(404);
    }
  });

  it('nests a reply under its comment and counts both', async () => {
    const root = await comment({ body: '  <script>x</script>  ' }).expect(201);
    expect(root.headers.location).toBe(`/posts/${postId}/comments`);
    expect(root.body).toMatchObject({
      body: '<script>x</script>',
      author: { name: 'Ana Souza', handle: 'ana.souza' },
      replies: [],
    });
    await comment({ body: 'resposta', parentId: root.body.id }).expect(201);

    const page = await thread();

    expect(page.meta.total).toBe(1);
    expect(page.data[0].replies.map((r: { body: string }) => r.body)).toEqual(['resposta']);
    expect(JSON.stringify(page)).not.toContain('@x.com');
    expect((await read()).commentsCount).toBe(2);
  });

  it('pages the top-level comments, oldest first', async () => {
    await comment({ body: 'primeiro' }).expect(201);
    await comment({ body: 'segundo' }).expect(201);

    const first = await thread('?limit=1');
    const second = await thread('?limit=1&page=2');

    expect(first.data[0].body).toBe('primeiro');
    expect(second.data[0].body).toBe('segundo');
    expect(first._links.next).toBe(`/posts/${postId}/comments?limit=1&page=2`);
  });

  it('rejects a reply to a reply, to another post or to nothing', async () => {
    const root = (await comment({ body: 'a' }).expect(201)).body;
    const reply = (await comment({ body: 'b', parentId: root.id }).expect(201)).body;

    await comment({ body: 'c', parentId: reply.id }).expect(400);
    await comment({ body: 'c', parentId: root.id }, otherPostId).expect(400);
    await comment({ body: 'c', parentId: MISSING }).expect(400);
    await comment({ body: 'c', parentId: 'abc' }).expect(400);
  });

  it.each(['', '   ', 'x'.repeat(1001), 'a\u0000b', undefined])(
    'rejects the body %j',
    async (body) => {
      await comment({ body }).expect(400);
    },
  );
});
