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
    // HTML forms always declare a (non-JSON) Content-Type, so that is what we refuse.
    // No Content-Type at all (e.g. a body-less browser POST) is harmless: nothing is parsed.
    // req.is() → null when there's no body (e.g. GET with a stray header), false on mismatch.
    const declaresType = req.headers['content-type'] !== undefined;
    if (declaresType && req.is('application/json') === false) {
      throw new UnsupportedMediaTypeException(
        'Only application/json request bodies are accepted',
      );
    }

    next();
  }
}
