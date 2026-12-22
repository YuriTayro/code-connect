import { INestApplication } from '@nestjs/common';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import { count, isNotNull, isNull } from 'drizzle-orm';
import { seed } from '../src/db/seed.js';
import { comments, postLikes, posts, users } from '../src/db/schema.js';
import { createTestDatabase, truncateUsers } from './database.js';
import { createApp } from './fixtures.js';

describe('Seed (e2e)', () => {
  const db = createTestDatabase();
  const disk = new InMemoryDisk();
  let app: INestApplication;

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
  });

  afterAll(async () => {
    await app.close();
    await db.$client.end();
  });

  const rows = async (table: typeof users | typeof posts | typeof comments | typeof postLikes) =>
    (await db.select({ n: count() }).from(table))[0].n;

  it('can run twice without duplicating', async () => {
    await seed(app, db);
    const first = [await rows(users), await rows(posts), await rows(comments), await rows(postLikes)];
    await seed(app, db);

    expect([await rows(users), await rows(posts), await rows(comments), await rows(postLikes)]).toEqual(first);
    expect(first.slice(0, 2)).toEqual([4, 12]);
    expect(first[3]).toBeGreaterThan(0);
  });

  it('leaves both kinds of missing thumbnail, and real images for the rest', async () => {
    await seed(app, db);

    const withoutKey = await db.select().from(posts).where(isNull(posts.thumbnailKey));
    const withKey = await db.select({ key: posts.thumbnailKey }).from(posts).where(isNotNull(posts.thumbnailKey));
    const missing = withKey.filter(({ key }) => !disk.keys().includes(key!));

    expect(withoutKey).toHaveLength(2);
    expect(missing).toHaveLength(1);
    expect(disk.keys()).toHaveLength(6);
    expect((await db.select().from(comments).where(isNotNull(comments.parentId))).length).toBeGreaterThan(0);
  });

  it('refuses to run in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    await expect(seed(app, db)).rejects.toThrow(/production/);
    vi.unstubAllEnvs();
    expect(await rows(users)).toBe(0);
  });
});
