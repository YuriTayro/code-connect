import { CurrentUser, Public } from '@nestjs/authentication';
import { Body, Controller, Get, Header, Param, Post, Query, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import type { User } from '../users/user.js';
import { CommentsService } from './comments.service.js';
import { CommentDto, CommentPageDto } from './dto/comment-response.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { PageQueryDto } from './dto/page-query.dto.js';

@ApiTags('comments')
@Controller('posts/:id/comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'no-cache')
  @ApiOperation({ summary: 'Top-level comments with their replies' })
  @ApiOkResponse({ type: CommentPageDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  list(@Param('id') id: string, @Query() query: PageQueryDto) {
    return this.comments.list(id, query.page, query.limit ?? 10);
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Comment on a post or reply to a comment' })
  @ApiCreatedResponse({ type: CommentDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async create(
    @Param('id') id: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    const comment = await this.comments.create(id, user, dto);
    res.location(`/posts/${id}/comments`);
    return comment;
  }
}
