import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  NotContains,
} from 'class-validator';
import { Trim } from '../../common/trim.js';

/** Forms send CRLF line breaks, which would count twice against the limit. */
const toLineFeeds = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/\r\n/g, '\n') : value;

export class CreatePostDto {
  @ApiProperty({ maxLength: 120 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @NotContains('\0')
  title: string;

  @ApiProperty({ maxLength: 2000 })
  @Transform(toLineFeeds)
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  @NotContains('\0')
  description: string;

  @ApiPropertyOptional({ maxLength: 20000 })
  @IsOptional()
  // Indentation is kept: no trimming.
  @Transform(toLineFeeds)
  @IsString()
  @MaxLength(20_000)
  @NotContains('\0')
  code?: string;

  @ApiPropertyOptional({
    type: [String],
    maxItems: 5,
    description: 'Repeat the field once per tag.',
  })
  @IsOptional()
  @Transform(({ value }) =>
    (typeof value === 'string' ? [value] : value)?.map?.((tag: unknown) =>
      typeof tag === 'string' ? tag.trim() : tag,
    ),
  )
  @ArrayMaxSize(5)
  @ArrayUnique((tag) => String(tag).toLowerCase())
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(30, { each: true })
  @NotContains('\0', { each: true })
  tags?: string[];
}
