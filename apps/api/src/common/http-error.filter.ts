import { STATUS_CODES } from 'node:http';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Response } from 'express';

/**
 * Gives every HTTP error the same body: `{ statusCode, message, error }`.
 * Errors that carry more (like the auth guard's `errorCode`) keep it.
 */
@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const status = exception.getStatus();
    const body = exception.getResponse();
    const fields =
      typeof body === 'string'
        ? { message: body }
        : (body as Record<string, unknown>);

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({ error: STATUS_CODES[status], ...fields, statusCode: status });
  }
}
