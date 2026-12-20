import { ApiProperty } from '@nestjs/swagger';

export class TokenLinksDto {
  @ApiProperty({ example: '/users/me' })
  me: string;
}

export class TokenResponseDto {
  @ApiProperty({ description: 'JWT to send as `Authorization: Bearer <token>`.' })
  accessToken: string;

  @ApiProperty({ description: 'Opaque, single-use token. Kept in memory only.' })
  refreshToken: string;

  @ApiProperty({ description: 'Seconds until the access token expires.', example: 900 })
  expiresIn: number;

  @ApiProperty({ type: TokenLinksDto })
  _links: TokenLinksDto;
}
