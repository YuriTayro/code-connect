import { ApiProperty } from '@nestjs/swagger';

export class Author {
  @ApiProperty({ example: 'Ana Souza' })
  name: string;

  @ApiProperty({
    example: 'ana.souza',
    description: 'Derived from the name; not unique.',
  })
  handle: string;
}

/** The only fields of a user that posts and comments expose. */
export function toAuthor(name: string): Author {
  const handle = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._]/g, '');
  return { name, handle: handle || 'usuario' };
}
