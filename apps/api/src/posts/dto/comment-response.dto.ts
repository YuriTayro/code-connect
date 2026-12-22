import { ApiProperty } from '@nestjs/swagger';
import { PageLinksDto, PageMetaDto } from '../../common/page.js';
import { Author } from '../author.js';

export class CommentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  body: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: Author })
  author: Author;

  @ApiProperty({
    type: () => [CommentDto],
    description: 'Empty for a reply: there is one level only.',
  })
  replies: CommentDto[];
}

export class CommentPageDto {
  @ApiProperty({ type: [CommentDto] })
  data: CommentDto[];

  @ApiProperty({ type: PageMetaDto })
  meta: PageMetaDto;

  @ApiProperty({ type: PageLinksDto })
  _links: PageLinksDto;
}
