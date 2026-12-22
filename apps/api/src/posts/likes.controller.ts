import { CurrentUser } from '@nestjs/authentication';
import { Controller, Delete, HttpCode, Param, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import type { User } from '../users/user.js';
import { PostsService } from './posts.service.js';

@ApiTags('likes')
@ApiBearerAuth()
@ApiNoContentResponse()
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiNotFoundResponse({ type: ErrorResponseDto })
@Controller('posts/:id/likes/me')
export class LikesController {
  constructor(private readonly posts: PostsService) {}

  @Put()
  @HttpCode(204)
  @ApiOperation({ summary: 'Like a post' })
  like(@Param('id') id: string, @CurrentUser() user: User) {
    return this.posts.setLike(id, user.id, true);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove my like' })
  unlike(@Param('id') id: string, @CurrentUser() user: User) {
    return this.posts.setLike(id, user.id, false);
  }
}
