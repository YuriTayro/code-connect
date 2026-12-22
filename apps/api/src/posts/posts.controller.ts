import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import type { User } from '../users/user.js';
import { ListPostsDto } from './dto/list-posts.dto.js';
import { PostDetailDto, PostPageDto } from './dto/post-response.dto.js';
import { PostsService } from './posts.service.js';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Authenticate({ optional: true })
  @Get()
  @Header('Cache-Control', 'private, no-cache')
  @Header('Vary', 'Authorization')
  @ApiOperation({ summary: 'List and search posts' })
  @ApiOkResponse({ type: PostPageDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid query' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Invalid or expired token (the token itself is optional)',
  })
  list(@Query() query: ListPostsDto, @CurrentUser() user: User | null) {
    return this.posts.list(query, user?.id);
  }

  @Authenticate({ optional: true })
  @Get(':id')
  @Header('Cache-Control', 'private, no-cache')
  @Header('Vary', 'Authorization')
  @ApiOperation({ summary: 'Read one post' })
  @ApiOkResponse({ type: PostDetailDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  findOne(@Param('id') id: string, @CurrentUser() user: User | null) {
    return this.posts.findOne(id, user?.id);
  }
}
