import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { isUUID } from 'class-validator';
import { and, arrayContains, count, desc, eq, sql, type SQL } from 'drizzle-orm';
import { pageOf, type Paginated } from '../common/page.js';
import type { Database } from '../db/database.js';
import { driverError } from '../db/driver-error.js';
import { postLikes, posts, users } from '../db/schema.js';
import { toAuthor } from './author.js';
import type { CreatePostDto } from './dto/create-post.dto.js';
import type { ListPostsDto } from './dto/list-posts.dto.js';
import type {
  PostDetailDto,
  PostSummaryDto,
} from './dto/post-response.dto.js';

// The outer column is spelled out: inside a subquery a bare `id` is ambiguous.
const likesCount = sql<number>`(select count(*)::int from post_likes l where l.post_id = "posts"."id")`;
const commentsCount = sql<number>`(select count(*)::int from comments c where c.post_id = "posts"."id")`;

function likedBy(viewerId?: string): SQL<boolean> {
  return viewerId
    ? sql<boolean>`exists (select 1 from post_likes l where l.post_id = "posts"."id" and l.user_id = ${viewerId})`
    : sql<boolean>`false`;
}

@Injectable()
export class PostsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async list(
    query: ListPostsDto,
    viewerId?: string,
  ): Promise<Paginated<PostSummaryDto>> {
    const { q, tag, sort, page } = query;
    const limit = query.limit ?? 6;
    const where = and(
      q
        ? sql`${posts.searchVector} @@ websearch_to_tsquery('pt_unaccent', search_normalize(${q}))`
        : undefined,
      tag?.length ? arrayContains(posts.tags, tag) : undefined,
    );
    const order = [desc(posts.createdAt), desc(posts.id)];

    const [rows, [{ total }]] = await Promise.all([
      this.select(viewerId)
        .where(where)
        .orderBy(...(sort === 'popular' ? [desc(likesCount), ...order] : order))
        .limit(limit)
        .offset((page - 1) * limit)
        .catch(driverError),
      this.db
        .select({ total: count() })
        .from(posts)
        .where(where)
        .catch(driverError),
    ]);

    return pageOf(
      rows.map((row) => this.toSummary(row)),
      total,
      page,
      limit,
      '/posts',
      { q: q || undefined, tag, sort },
    );
  }

  async findOne(id: string, viewerId?: string): Promise<PostDetailDto> {
    // Postgres raises an error, not an empty result, for a malformed uuid.
    const [row] = isUUID(id)
      ? await this.select(viewerId).where(eq(posts.id, id)).catch(driverError)
      : [];
    if (!row) {
      throw new NotFoundException('Post not found');
    }
    return Object.assign(this.toSummary(row), { code: row.post.code });
  }

  async create(
    authorId: string,
    { title, description, code, tags }: CreatePostDto,
    thumbnailKey?: string,
  ): Promise<string> {
    const [{ id }] = await this.db
      .insert(posts)
      .values({
        authorId,
        title,
        description,
        code: code || null,
        tags,
        thumbnailKey,
      })
      .returning({ id: posts.id })
      .catch(driverError);
    return id;
  }

  async thumbnailKey(id: string): Promise<string> {
    const [row] = isUUID(id)
      ? await this.db
          .select({ key: posts.thumbnailKey })
          .from(posts)
          .where(eq(posts.id, id))
          .catch(driverError)
      : [];
    if (!row?.key) {
      throw new NotFoundException('Thumbnail not found');
    }
    return row.key;
  }

  async assertExists(id: string): Promise<void> {
    const [row] = isUUID(id)
      ? await this.db
          .select({ id: posts.id })
          .from(posts)
          .where(eq(posts.id, id))
          .catch(driverError)
      : [];
    if (!row) {
      throw new NotFoundException('Post not found');
    }
  }

  async setLike(postId: string, userId: string, liked: boolean): Promise<void> {
    await this.assertExists(postId);
    if (liked) {
      // The primary key, not a prior lookup, keeps concurrent likes to one.
      await this.db
        .insert(postLikes)
        .values({ postId, userId })
        .onConflictDoNothing()
        .catch(driverError);
      return;
    }
    await this.db
      .delete(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)))
      .catch(driverError);
  }

  private select(viewerId?: string) {
    return this.db
      .select({
        post: {
          id: posts.id,
          title: posts.title,
          description: posts.description,
          code: posts.code,
          tags: posts.tags,
          thumbnailKey: posts.thumbnailKey,
          createdAt: posts.createdAt,
        },
        authorName: users.name,
        likesCount,
        commentsCount,
        likedByMe: likedBy(viewerId),
      })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId))
      .$dynamic();
  }

  private toSummary(
    row: Awaited<ReturnType<PostsService['select']>>[number],
  ): PostSummaryDto {
    const { post } = row;
    const self = `/posts/${post.id}`;
    const thumbnail = post.thumbnailKey ? `${self}/thumbnail` : undefined;
    return {
      id: post.id,
      title: post.title,
      description: post.description,
      tags: post.tags,
      thumbnailUrl: thumbnail ?? null,
      likesCount: row.likesCount,
      commentsCount: row.commentsCount,
      likedByMe: row.likedByMe,
      author: toAuthor(row.authorName),
      createdAt: post.createdAt,
      _links: {
        self,
        comments: `${self}/comments`,
        likes: `${self}/likes/me`,
        ...(thumbnail && { thumbnail }),
      },
    };
  }
}
