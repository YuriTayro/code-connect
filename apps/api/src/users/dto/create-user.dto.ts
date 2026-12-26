import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  NotContains,
} from 'class-validator';
import { Trim } from '../../common/trim.js';

export class CreateUserDto {
  @ApiProperty({ example: 'Ana Souza', maxLength: 100 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  // Postgres text cannot hold NUL: reject it here instead of failing with 500.
  @NotContains('\0')
  name: string;

  @ApiProperty({
    example: 'ana@example.com',
    description: 'Unique, compared ignoring case and surrounding spaces.',
  })
  @Trim()
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'correct-horse-battery', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}
