import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, count, eq, inArray, isNull } from 'drizzle-orm';
import { pageOf, type Paginated } from '../common/page.js';
import type { Database } from '../db/database.js';
import { driverError } from '../db/driver-error.js';
import { comments, users } from '../db/schema.js';
import type { User } from '../users/user.js';
import { toAuthor } from './author.js';
import type { CommentDto } from './dto/comment-response.dto.js';
import type { CreateCommentDto } from './dto/create-comment.dto.js';
import { PostsService } from './posts.service.js';

interface CommentRow {
  id: string;
  body: string;
  createdAt: Date;
  authorName: string;
}

@Injectable()
export class CommentsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly posts: PostsService,
  ) {}

  async list(
    postId: string,
    page: number,
    limit: number,
  ): Promise<Paginated<CommentDto>> {
    await this.posts.assertExists(postId);
    const roots = and(eq(comments.postId, postId), isNull(comments.parentId));

    const [rows, [{ total }]] = await Promise.all([
      this.select()
        .where(roots)
        .orderBy(asc(comments.createdAt), asc(comments.id))
        .limit(limit)
        .offset((page - 1) * limit)
        .catch(driverError),
      this.db
        .select({ total: count() })
        .from(comments)
        .where(roots)
        .catch(driverError),
    ]);
    const replies = rows.length
      ? await this.select()
          .where(
            // The post filter lets the query use `comments_post_id_idx`.
            and(
              eq(comments.postId, postId),
              inArray(
                comments.parentId,
                rows.map((row) => row.id),
              ),
            ),
          )
          .orderBy(asc(comments.createdAt), asc(comments.id))
          .catch(driverError)
      : [];

    const data = rows.map((root) =>
      this.toComment(
        root,
        replies.filter((r) => r.parentId === root.id),
      ),
    );
    return pageOf(data, total, page, limit, `/posts/${postId}/comments`);
  }

  async create(
    postId: string,
    author: User,
    { body, parentId }: CreateCommentDto,
  ): Promise<CommentDto> {
    await this.posts.assertExists(postId);
    if (parentId) {
      const [parent] = await this.db
        .select({ postId: comments.postId, parentId: comments.parentId })
        .from(comments)
        .where(eq(comments.id, parentId))
        .catch(driverError);
      if (!parent || parent.postId !== postId || parent.parentId) {
        throw new BadRequestException(
          'parentId must be a top-level comment of this post',
        );
      }
    }
    const [created] = await this.db
      .insert(comments)
      .values({ postId, authorId: author.id, parentId, body })
      .returning()
      .catch(driverError);
    return this.toComment({ ...created, authorName: author.name });
  }

  private select() {
    return this.db
      .select({
        id: comments.id,
        parentId: comments.parentId,
        body: comments.body,
        createdAt: comments.createdAt,
        authorName: users.name,
      })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.authorId))
      .$dynamic();
  }

  private toComment(row: CommentRow, replies: CommentRow[] = []): CommentDto {
    return {
      id: row.id,
      body: row.body,
      createdAt: row.createdAt,
      author: toAuthor(row.authorName),
      replies: replies.map((reply) => this.toComment(reply)),
    };
  }
}
