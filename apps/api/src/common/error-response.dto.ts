import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** The error shape every endpoint shares (Nest's default). */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({
    description: 'One message, or one per failed validation rule.',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['email must be an email'],
  })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiPropertyOptional({
    description: 'Machine-readable reason, sent by the auth guard on 401.',
    example: 'missing_credentials',
  })
  errorCode?: string;
}
