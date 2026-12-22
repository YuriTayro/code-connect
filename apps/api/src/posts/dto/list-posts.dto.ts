import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  NotContains,
} from 'class-validator';
import { Trim } from '../../common/trim.js';
import { PageQueryDto } from './page-query.dto.js';

export const SORTS = ['recent', 'popular'] as const;

export class ListPostsDto extends PageQueryDto {
  @ApiPropertyOptional({
    maxLength: 200,
    description: 'Full-text search over title, tags and description.',
  })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  @NotContains('\0')
  q?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Repeatable; a post must have every tag.',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? [value] : value))
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  @NotContains('\0', { each: true })
  tag?: string[];

  @ApiPropertyOptional({ enum: SORTS, default: 'recent' })
  @IsOptional()
  @IsIn(SORTS)
  sort: (typeof SORTS)[number] = 'recent';
}
