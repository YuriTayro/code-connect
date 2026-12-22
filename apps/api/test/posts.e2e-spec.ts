import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { postLikes } from '../src/db/schema.js';
import { createTestDatabase, truncateUsers } from './database.js';
import { createApp, createUser, insertPost } from './fixtures.js';

describe('Reading posts (e2e)', () => {
  const db = createTestDatabase();
  let app: INestApplication<App>;
  let ana: { id: string; token: string };
  let guide: string;
  let api: string;

  const get = (url: string) => request(app.getHttpServer()).get(url);
  const titles = async (url: string): Promise<string[]> =>
    (await get(url).expect(200)).body.data.map((p: { title: string }) => p.title);
  const day = (n: number) => new Date(Date.UTC(2026, 0, n));

  beforeAll(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    await truncateUsers(db);
    ana = await createUser(app, db, 'Ána  Souza!');
    guide = await insertPost(db, ana.id, {
      title: 'Guia de Programação',
      tags: ['React', 'CSS'],
      code: 'const a = 1',
      createdAt: day(1),
    });
    api = await insertPost(db, ana.id, {
      title: 'API com Nest',
      tags: ['React'],
      createdAt: day(2),
    });
  });

  afterAll(async () => {
    await app.close();
    await db.$client.end();
  });

  it('lists posts to a visitor without leaking emails', async () => {
    const res = await get('/posts').expect(200);

    expect(res.body.data[1]).toEqual({
      id: guide,
      title: 'Guia de Programação',
      description: 'Texto',
      tags: ['React', 'CSS'],
      thumbnailUrl: null,
      likesCount: 0,
      commentsCount: 0,
      likedByMe: false,
      author: { name: 'Ána  Souza!', handle: 'ana.souza' },
      createdAt: day(1).toISOString(),
      _links: {
        self: `/posts/${guide}`,
        comments: `/posts/${guide}/comments`,
        likes: `/posts/${guide}/likes/me`,
      },
    });
    expect(res.body.meta).toEqual({ page: 1, limit: 6, total: 2, totalPages: 1 });
    expect(res.text).not.toContain('@x.com');
    expect(res.headers['cache-control']).toBe('private, no-cache');
    expect(res.headers.vary).toContain('Authorization');
    expect(res.headers.etag).toBeDefined();
  });

  it('sorts by date or by likes, newest first on a tie', async () => {
    expect(await titles('/posts')).toEqual(['API com Nest', 'Guia de Programação']);
    expect(await titles('/posts?sort=popular')).toEqual(['API com Nest', 'Guia de Programação']);

    await db.insert(postLikes).values({ postId: guide, userId: ana.id });

    expect(await titles('/posts?sort=popular')).toEqual(['Guia de Programação', 'API com Nest']);
  });

  it('searches and filters by every tag', async () => {
    expect(await titles('/posts?q=programacao')).toEqual(['Guia de Programação']);
    expect(await titles('/posts?tag=React&tag=CSS')).toEqual(['Guia de Programação']);
    expect(await titles('/posts?tag=React&q=nest&sort=popular')).toEqual(['API com Nest']);
    expect(await titles('/posts?q=inexistente')).toEqual([]);
  });

  it.each([
    'aplicação',
    'aplicações',
    'aplicacoes',
    'botão',
    'botões',
    'node',
    'node.js',
    'react',
    'vue',
  ])('finds the post by q=%s', async (q) => {
    await insertPost(db, ana.id, {
      title: 'Botões de aplicação em Node.js',
      tags: ['React/Vue'],
    });

    expect(await titles(`/posts?q=${encodeURIComponent(q)}`)).toContain(
      'Botões de aplicação em Node.js',
    );
  });

  it.each(['"', 'c++', 'de a o', 'x'.repeat(200)])('survives q=%s', async (q) => {
    await get(`/posts?q=${encodeURIComponent(q)}`).expect(200);
  });

  it('ignores a blank q', async () => {
    expect(await titles('/posts?q=%20%20%20')).toHaveLength(2);
  });

  it('paginates and keeps the filters in the links', async () => {
    const first = (await get('/posts?limit=1&tag=React&sort=popular&q=nest%20api').expect(200)).body;
    expect(first._links.self).toContain('tag=React');

    const page = (await get('/posts?limit=1&tag=React').expect(200)).body;
    expect(page._links.next).toBe('/posts?tag=React&sort=recent&limit=1&page=2');
    expect(page._links.prev).toBeUndefined();

    const second = (await get(page._links.next).expect(200)).body;
    expect(second._links.prev).toBe('/posts?tag=React&sort=recent&limit=1&page=1');
    expect(second._links.next).toBeUndefined();

    const beyond = (await get('/posts?page=99').expect(200)).body;
    expect(beyond.data).toEqual([]);
    expect(beyond.meta.total).toBe(2);
  });

  it.each(['page=0', 'page=abc', 'page=1e30', 'limit=51', 'sort=x', 'q=a%00', 'tag=a%00', 'other=1'])(
    'returns 400 for %s',
    async (query) => {
      await get(`/posts?${query}`).expect(400);
    },
  );

  it('reads one post with its code', async () => {
    const res = await get(`/posts/${guide}`).expect(200);

    expect(res.body.code).toBe('const a = 1');
    expect(res.headers['cache-control']).toBe('private, no-cache');
    await get('/posts/00000000-0000-4000-8000-000000000000').expect(404);
    await get('/posts/abc').expect(404);
  });

  it('tells a logged-in user what they liked, and rejects a bad token', async () => {
    await db.insert(postLikes).values({ postId: api, userId: ana.id });

    const res = await get('/posts').set('Authorization', `Bearer ${ana.token}`).expect(200);

    expect(res.body.data.map((p: { likedByMe: boolean }) => p.likedByMe)).toEqual([true, false]);
    await get('/posts').set('Authorization', 'Bearer not.a.jwt').expect(401);
    await get(`/posts/${api}`).set('Authorization', 'Bearer not.a.jwt').expect(401);
  });

  it('lists the most used tags to anyone', async () => {
    const res = await get('/tags').expect(200);

    expect(res.body).toEqual({
      data: [
        { name: 'React', count: 2 },
        { name: 'CSS', count: 1 },
      ],
      _links: { self: '/tags' },
    });
  });
});
