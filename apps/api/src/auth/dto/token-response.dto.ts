export class TokenLinksDto {
  me: string;
}

export class TokenResponseDto {
  accessToken: string;
  refreshToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
  _links: TokenLinksDto;
}
