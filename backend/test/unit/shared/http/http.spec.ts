import {
  ArgumentsHost,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import {
  EmailAlreadyExistsException,
  InvalidCredentialsException,
  UserNotFoundException,
  type DomainErrorCode,
} from '@shared/domain/exceptions/domain.exception';
import { AllExceptionsFilter, type ErrorBody } from '@shared/http/all-exceptions.filter';
import { DOMAIN_ERROR_STATUS } from '@shared/http/domain-error-status.map';
import { JsonOnlyMiddleware } from '@shared/http/json-only.middleware';
import {
  RequestValidationException,
  validationExceptionFactory,
} from '@shared/http/validation.exception';

function run(exception: unknown): { status: number; body: ErrorBody } {
  let status = 0;
  let body = {} as ErrorBody;
  const res = {
    status: (code: number) => {
      status = code;
      return res;
    },
    json: (payload: ErrorBody) => {
      body = payload;
    },
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ url: '/api/test', id: 'req-123' }),
      getResponse: () => res,
    }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(exception, host);
  return { status, body };
}

describe('AllExceptionsFilter — one error contract for everything', () => {
  it.each([
    [new EmailAlreadyExistsException(), 409, 'EMAIL_TAKEN'],
    [new InvalidCredentialsException(), 401, 'INVALID_CREDENTIALS'],
    [new UserNotFoundException(), 404, 'USER_NOT_FOUND'],
    [new NotFoundException('Cannot GET /x'), 404, 'NOT_FOUND'],
    [new BadRequestException('nope'), 400, 'BAD_REQUEST'],
    [new UnsupportedMediaTypeException('json only'), 415, 'UNSUPPORTED_MEDIA_TYPE'],
    [new ThrottlerException(), 429, 'TOO_MANY_REQUESTS'],
    [new ServiceUnavailableException(), 503, 'SERVICE_UNAVAILABLE'],
  ])('%s → %i %s', (exception, status, code) => {
    const result = run(exception);
    expect(result.status).toBe(status);
    expect(result.body).toMatchObject({ statusCode: status, code, path: '/api/test', requestId: 'req-123' });
    expect(typeof result.body.timestamp).toBe('string');
  });

  it('validation errors carry field-level details', () => {
    const { status, body } = run(
      new RequestValidationException([{ field: 'password', messages: ['Password is required'] }]),
    );
    expect(status).toBe(400);
    expect(body).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field: 'password', messages: ['Password is required'] }],
    });
  });

  it('friendly fixed text for 429 and 503 (no library wording leaks)', () => {
    expect(run(new ThrottlerException()).body.message).toBe('Too many requests, please try again later');
    expect(run(new ServiceUnavailableException()).body.message).toBe('Service temporarily unavailable');
  });

  it('regression: parser text in a 400 (Nest wraps body-parser SyntaxErrors) is never echoed', () => {
    const { body } = run(new BadRequestException("Expected property name or '}' in JSON at position 1"));
    expect(body.message).toBe('Malformed request');
  });

  it('body-parser errors (http-errors shape) keep their 4xx status with a generic message', () => {
    expect(run(Object.assign(new Error('entity too large'), { status: 413 })).body).toMatchObject({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body is too large',
    });
    expect(run(Object.assign(new SyntaxError('Unexpected token'), { status: 400 })).body.message).toBe(
      'Malformed request',
    );
  });

  it('unknown errors → generic 500: no stack, no internal message leaked', () => {
    const { status, body } = run(new Error('MongoNetworkError: connection 10.0.0.5:27017 refused'));
    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(body)).not.toMatch(/Mongo|10\.0\.0\.5|stack/);
  });
});

describe('DOMAIN_ERROR_STATUS', () => {
  it('maps every domain error code to an HTTP status', () => {
    const codes: DomainErrorCode[] = ['EMAIL_TAKEN', 'INVALID_CREDENTIALS', 'USER_NOT_FOUND'];
    for (const code of codes) expect(DOMAIN_ERROR_STATUS[code]).toBeGreaterThanOrEqual(400);
  });
});

describe('validationExceptionFactory', () => {
  it('flattens nested class-validator errors into "parent.child" fields', () => {
    const exception = validationExceptionFactory([
      {
        property: 'profile',
        children: [{ property: 'name', constraints: { minLength: 'too short' }, children: [] }],
      },
    ] as never);
    expect(exception.details).toEqual([{ field: 'profile.name', messages: ['too short'] }]);
  });
});

describe('JsonOnlyMiddleware — CSRF hardening', () => {
  const middleware = new JsonOnlyMiddleware();
  const call = (contentType: string | undefined, isJson: boolean | null) => {
    const req = {
      headers: contentType ? { 'content-type': contentType } : {},
      is: () => (isJson === null ? null : isJson ? 'application/json' : false),
    } as unknown as Request;
    const next = jest.fn();
    let error: unknown;
    try {
      middleware.use(req, {} as Response, next);
    } catch (e) {
      error = e;
    }
    return { next, error };
  };

  it.each([
    ['application/x-www-form-urlencoded'],
    ['multipart/form-data; boundary=x'],
    ['text/plain'],
  ])('rejects %s body with 415 (what HTML forms can send)', (type) => {
    const { next, error } = call(type, false);
    expect(error).toBeInstanceOf(UnsupportedMediaTypeException);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows JSON bodies', () => {
    expect(call('application/json', true).next).toHaveBeenCalled();
  });

  it('allows requests that declare no body (body-less browser POST, e.g. logout)', () => {
    expect(call(undefined, false).next).toHaveBeenCalled();
  });

  it('allows a stray JSON header on a body-less GET (regression)', () => {
    expect(call('application/json', null).next).toHaveBeenCalled();
  });
});
