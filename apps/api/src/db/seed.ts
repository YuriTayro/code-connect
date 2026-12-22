import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PasswordHasher } from '@nestjs/authentication';
import { INestApplicationContext } from '@nestjs/common';
import { getDiskToken, type StorageDisk } from '@nestjs/storage';
import { THUMBNAIL_CACHE_CONTROL } from '../posts/thumbnail-rules.js';
import { THUMBNAILS } from '../storage/storage.config.js';
import type { Database } from './database.js';
import { driverError } from './driver-error.js';
import { comments, postLikes, posts, users } from './schema.js';
import {
  SEED_PASSWORD,
  seedComments,
  seedLikes,
  seedPosts,
  seedUsers,
} from './seed-data.js';

// Same depth from `src/db` (tests) and `dist/db` (the script).
const IMAGES = join(import.meta.dirname, '../../seed/images');

/** Inserts the example content. Safe to run again. */
export async function seed(
  app: INestApplicationContext,
  db: Database,
): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The seed does not run in production');
  }
  const disk = app.get<StorageDisk>(getDiskToken(THUMBNAILS), { strict: false });
  for (let n = 1; n <= 6; n++) {
    await disk.put(`seed-post-${n}.png`, await readFile(join(IMAGES, `post-${n}.png`)), {
      contentType: 'image/png',
      cacheControl: THUMBNAIL_CACHE_CONTROL,
    });
  }

  const passwordHash = await app
    .get(PasswordHasher, { strict: false })
    .hash(SEED_PASSWORD);
  await db
    .insert(users)
    .values(seedUsers.map((user) => ({ ...user, passwordHash })))
    .onConflictDoNothing()
    .catch(driverError);
  await db
    .insert(posts)
    .values(
      seedPosts.map(({ image, ...post }) => ({
        ...post,
        thumbnailKey: image ? `seed-post-${image}.png` : null,
      })),
    )
    .onConflictDoNothing()
    .catch(driverError);
  // Roots first: a reply needs its parent.
  await db.insert(comments).values(seedComments).onConflictDoNothing().catch(driverError);
  await db.insert(postLikes).values(seedLikes).onConflictDoNothing().catch(driverError);
}
