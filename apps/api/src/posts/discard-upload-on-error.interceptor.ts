import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import type { Request, Response } from 'express';
import { catchError, Observable } from 'rxjs';
import { THUMBNAILS } from '../storage/storage.config.js';

/**
 * The upload is stored before the body is validated: when the request fails
 * before a post refers to the file, the file is removed. The handler sets
 * `res.locals.uploadSaved` once that post exists.
 */
@Injectable()
export class DiscardUploadOnErrorInterceptor implements NestInterceptor {
  constructor(@InjectDisk(THUMBNAILS) private readonly disk: StorageDisk) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request & { file?: StoredUpload }>();
    const res = http.getResponse<Response>();
    return next.handle().pipe(
      catchError(async (error: unknown) => {
        if (req.file && !res.locals.uploadSaved) await this.disk.delete(req.file.key);
        throw error;
      }),
    );
  }
}
