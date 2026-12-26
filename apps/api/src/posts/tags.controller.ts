import { Public } from '@nestjs/authentication';
import { Controller, Get, Header } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { sql } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { driverError } from '../db/driver-error.js';

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({ summary: 'The ten most used tags' })
  @ApiOkResponse({ description: '`{ data: [{ name, count }], _links }`' })
  async list() {
    const { rows } = await this.db
      .execute<{ name: string; count: number }>(
        sql`select name, count(*)::int as count
            from posts, unnest(posts.tags) as name
            group by name
            order by count desc, name
            limit 10`,
      )
      .catch(driverError);
    return { data: rows, _links: { self: '/tags' } };
  }
}
