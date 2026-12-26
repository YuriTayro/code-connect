import { sql } from 'drizzle-orm';
import { postLikes, posts, users } from '../src/db/schema.js';
import { createTestDatabase, truncateUsers } from './database.js';

describe('Posts schema (e2e)', () => {
  const db = createTestDatabase();
  let authorId: string;
  let postId: string;

  beforeEach(async () => {
    await truncateUsers(db);
    [{ id: authorId }] = await db
      .insert(users)
      .values({ name: 'Ana', email: 'ana@x.com', passwordHash: 'x' })
      .returning({ id: users.id });
    [{ id: postId }] = await db
      .insert(posts)
      .values({
        authorId,
        title: 'Guia de Programação',
        description: 'Componentes reutilizáveis',
        tags: ['React'],
      })
      .returning({ id: posts.id });
  });

  afterAll(async () => {
    await db.$client.end();
  });

  it('finds a post ignoring accents and inflection', async () => {
    for (const term of ['programacao', 'componente', 'react']) {
      const rows = await db
        .select({ id: posts.id })
        .from(posts)
        .where(
          sql`${posts.searchVector} @@ websearch_to_tsquery('pt_unaccent', ${term})`,
        );
      expect(rows, term).toHaveLength(1);
    }
  });

  it('does not allow liking the same post twice', async () => {
    const like = { postId, userId: authorId };
    await db.insert(postLikes).values(like);

    await expect(db.insert(postLikes).values(like)).rejects.toMatchObject({
      cause: { code: '23505' },
    });
  });
});
