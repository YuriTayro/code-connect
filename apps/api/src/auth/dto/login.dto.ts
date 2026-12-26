import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.js';

export class LoginDto {
  @ApiProperty({ example: 'ana@example.com' })
  @Trim()
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'correct-horse-battery', maxLength: 128 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}
