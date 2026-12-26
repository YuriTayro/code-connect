import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  NotContains,
} from 'class-validator';
import { Trim } from '../../common/trim.js';

export class CreateCommentDto {
  @ApiProperty({ maxLength: 1000 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  @NotContains('\0')
  body: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'A top-level comment of the same post.',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string;
}
