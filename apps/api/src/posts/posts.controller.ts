import { Authenticate, CurrentUser, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import {
  InjectDisk,
  serveFile,
  StorageDisk,
  uploadToDisk,
  type StoredUpload,
} from '@nestjs/storage';
import type { Request, Response } from 'express';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import { THUMBNAILS } from '../storage/storage.config.js';
import type { User } from '../users/user.js';
import { DiscardUploadOnErrorInterceptor } from './discard-upload-on-error.interceptor.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { ListPostsDto } from './dto/list-posts.dto.js';
import { PostDetailDto, PostPageDto } from './dto/post-response.dto.js';
import { PostsService } from './posts.service.js';
import {
  MAX_THUMBNAIL_SIZE,
  THUMBNAIL_CACHE_CONTROL,
  THUMBNAIL_TYPES,
} from './thumbnail-rules.js';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(
    private readonly posts: PostsService,
    @InjectDisk(THUMBNAILS) private readonly thumbnails: StorageDisk,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('thumbnail', {
      storage: uploadToDisk({
        disk: THUMBNAILS,
        contentTypes: THUMBNAIL_TYPES,
        cacheControl: THUMBNAIL_CACHE_CONTROL,
      }),
      limits: { fileSize: MAX_THUMBNAIL_SIZE, files: 1, fields: 20 },
    }),
    DiscardUploadOnErrorInterceptor,
  )
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Publish a post',
    description:
      'The optional image goes in the `thumbnail` field: PNG, JPEG or WebP up to 2 MiB.',
  })
  @ApiCreatedResponse({ type: PostDetailDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponseDto,
    description: 'Image over 2 MiB',
  })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponseDto,
    description: 'Not a PNG, JPEG or WebP image',
  })
  async create(
    @Body() dto: CreatePostDto,
    @UploadedFile() file: StoredUpload | undefined,
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    const id = await this.posts.create(user.id, dto, file?.key);
    res.locals.uploadSaved = true;
    res.location(`/posts/${id}`);
    return this.posts.findOne(id, user.id);
  }

  @Public()
  @Get(':id/thumbnail')
  @ApiOperation({ summary: "The post's image" })
  @ApiOkResponse({ description: 'The image bytes' })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async thumbnail(
    @Param('id') id: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = await this.posts.thumbnailKey(id);
    return serveFile(this.thumbnails, key, { req, res, disposition: 'inline' });
  }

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
