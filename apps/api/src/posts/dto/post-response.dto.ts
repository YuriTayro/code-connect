import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PageLinksDto, PageMetaDto } from '../../common/page.js';
import { Author } from '../author.js';

export class PostLinksDto {
  @ApiProperty()
  self: string;

  @ApiProperty()
  comments: string;

  @ApiProperty()
  likes: string;

  @ApiPropertyOptional()
  thumbnail?: string;
}

export class PostSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl: string | null;

  @ApiProperty()
  likesCount: number;

  @ApiProperty()
  commentsCount: number;

  @ApiProperty()
  likedByMe: boolean;

  @ApiProperty({ type: Author })
  author: Author;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: PostLinksDto })
  _links: PostLinksDto;
}

export class PostDetailDto extends PostSummaryDto {
  @ApiProperty({ type: String, nullable: true })
  code: string | null;
}

export class PostPageDto {
  @ApiProperty({ type: [PostSummaryDto] })
  data: PostSummaryDto[];

  @ApiProperty({ type: PageMetaDto })
  meta: PageMetaDto;

  @ApiProperty({ type: PageLinksDto })
  _links: PageLinksDto;
}
