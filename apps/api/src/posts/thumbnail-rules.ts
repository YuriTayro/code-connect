export const THUMBNAIL_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_THUMBNAIL_SIZE = 2 * 1024 * 1024; // 2 MiB
/** Every upload gets a new key, so browsers may cache it for good. */
export const THUMBNAIL_CACHE_CONTROL = 'public, max-age=31536000, immutable';
