import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PageMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 6 })
  limit: number;

  @ApiProperty({ example: 12 })
  total: number;

  @ApiProperty({ example: 2 })
  totalPages: number;
}

export class PageLinksDto {
  @ApiProperty()
  self: string;

  @ApiPropertyOptional()
  next?: string;

  @ApiPropertyOptional()
  prev?: string;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMetaDto;
  _links: PageLinksDto;
}

/** `query` holds the filters to repeat in the links, in the order given. */
export function pageOf<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
  path: string,
  query: Record<string, string | string[] | undefined> = {},
): Paginated<T> {
  const link = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      for (const item of [value ?? []].flat()) params.append(key, item);
    }
    params.append('limit', String(limit));
    params.append('page', String(target));
    return `${path}?${params}`;
  };
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    meta: { page, limit, total, totalPages },
    _links: {
      self: link(page),
      ...(page < totalPages && { next: link(page + 1) }),
      ...(page > 1 && page <= totalPages && { prev: link(page - 1) }),
    },
  };
}
