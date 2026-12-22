import { ConfigService } from '@nestjs/config';
import { LocalDisk, type StorageModuleOptions } from '@nestjs/storage';

export const THUMBNAILS = 'thumbnails';

export function createStorageOptions(
  config: ConfigService,
): StorageModuleOptions {
  const root = config.get<string>('UPLOADS_DIR') || 'uploads';
  return {
    default: THUMBNAILS,
    disks: { [THUMBNAILS]: new LocalDisk({ root }) },
  };
}
