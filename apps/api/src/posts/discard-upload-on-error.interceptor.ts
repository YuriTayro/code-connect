import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import type { Request } from 'express';
import { catchError, Observable } from 'rxjs';
import { THUMBNAILS } from '../storage/storage.config.js';

/**
 * The upload is stored before the body is validated: when the request fails,
 * the file has no post and is removed.
 */
@Injectable()
export class DiscardUploadOnErrorInterceptor implements NestInterceptor {
  constructor(@InjectDisk(THUMBNAILS) private readonly disk: StorageDisk) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { file?: StoredUpload }>();
    return next.handle().pipe(
      catchError(async (error: unknown) => {
        if (req.file) await this.disk.delete(req.file.key);
        throw error;
      }),
    );
  }
}
