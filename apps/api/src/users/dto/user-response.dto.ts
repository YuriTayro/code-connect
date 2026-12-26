import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { User } from '../user.js';

export class UserLinksDto {
  @ApiProperty({ example: '/users/me' })
  self: string;

  @ApiPropertyOptional({ example: '/auth/tokens' })
  login?: string;
}

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Ana Souza' })
  name: string;

  @ApiProperty({ example: 'ana@example.com' })
  email: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: UserLinksDto })
  _links: UserLinksDto;

  static from(user: User, links: UserLinksDto): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      _links: links,
    };
  }
}
