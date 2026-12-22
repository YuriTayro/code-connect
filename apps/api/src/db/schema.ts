import { sql, type SQL } from 'drizzle-orm';
import {
  type AnyPgColumn,
  customType,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const tsvector = customType<{ data: string }>({
  dataType: () => 'tsvector',
});

const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  // Stored normalized (trimmed, lowercase), so `unique` ignores case.
  email: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

export const posts = pgTable(
  'posts',
  {
    id: uuid().primaryKey().defaultRandom(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    description: text().notNull(),
    code: text(),
    tags: text().array().notNull().default([]),
    thumbnailKey: text('thumbnail_key'),
    createdAt: createdAt(),
    // `pt_unaccent` and the functions come from the custom migrations.
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      (): SQL => sql`setweight(to_tsvector('pt_unaccent'::regconfig, search_document(title)), 'A') ||
        setweight(to_tsvector('pt_unaccent'::regconfig, search_document(immutable_tags_text(tags))), 'B') ||
        setweight(to_tsvector('pt_unaccent'::regconfig, search_document(description)), 'C')`,
    ),
  },
  (table) => [
    index('posts_search_idx').using('gin', table.searchVector),
    index('posts_tags_idx').using('gin', table.tags),
    index('posts_created_at_idx').on(table.createdAt),
  ],
);

export const postLikes = pgTable(
  'post_likes',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.postId, table.userId] })],
);

export const comments = pgTable(
  'comments',
  {
    id: uuid().primaryKey().defaultRandom(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => comments.id, {
      onDelete: 'cascade',
    }),
    body: text().notNull(),
    createdAt: createdAt(),
  },
  (table) => [index('comments_post_id_idx').on(table.postId)],
);
