import {
  Injectable,
  NestMiddleware,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

/**
 * CSRF hardening: the API only accepts JSON bodies.
 *
 * A malicious site can make the browser submit an HTML <form> to our API, but
 * forms can only send `application/x-www-form-urlencoded`, `multipart/form-data`
 * or `text/plain` — never JSON. Sending JSON cross-site requires `fetch`, which
 * triggers a CORS preflight that our origin allow-list rejects.
 * So: any request that declares a non-JSON body is refused with 415.
 */
@Injectable()
export class JsonOnlyMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    const contentType = req.headers['content-type'];

    if (contentType && !req.is('application/json')) {
      throw new UnsupportedMediaTypeException(
        'Only application/json request bodies are accepted',
      );
    }

    next();
  }
}
