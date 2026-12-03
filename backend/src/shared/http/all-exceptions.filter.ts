import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { DomainException } from '@shared/domain/exceptions/domain.exception';
import { DOMAIN_ERROR_STATUS } from '@shared/http/domain-error-status.map';
import {
  FieldError,
  RequestValidationException,
} from '@shared/http/validation.exception';

export interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: FieldError[];
  path: string;
  timestamp: string;
  requestId?: string;
}

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  429: 'TOO_MANY_REQUESTS',
  503: 'SERVICE_UNAVAILABLE',
};

/** Statuses whose library-generated messages are replaced with user-friendly text. */
const FIXED_MESSAGES: Record<number, string> = {
  // Nest maps body-parser SyntaxErrors to BadRequestException(err.message): never echo parser text.
  // (Validation 400s take the RequestValidationException branch and keep their field details.)
  400: 'Malformed request',
  429: 'Too many requests, please try again later',
  503: 'Service temporarily unavailable',
};

/** Errors raised by Express middleware (body-parser etc.) follow the http-errors shape. */
function isHttpError(err: unknown): err is { status: number; expose?: boolean } {
  return (
    typeof err === 'object' &&
    err !== null &&
    typeof (err as { status?: unknown }).status === 'number'
  );
}

/**
 * Single place that turns any thrown value into the public error contract.
 * Unknown errors become a generic 500 — internals (stack, DB messages) only go to logs.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request & { id?: string }>();
    const response = ctx.getResponse<Response>();

    const { statusCode, code, message, details } = this.normalize(exception);

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(exception);
    }

    const body: ErrorBody = {
      statusCode,
      code,
      message,
      ...(details ? { details } : {}),
      path: request.url,
      timestamp: new Date().toISOString(),
      requestId: request.id,
    };

    response.status(statusCode).json(body);
  }

  private normalize(exception: unknown) {
    if (exception instanceof DomainException) {
      return {
        statusCode: DOMAIN_ERROR_STATUS[exception.code],
        code: exception.code,
        message: exception.message,
      };
    }

    if (exception instanceof RequestValidationException) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: exception.details,
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const res = exception.getResponse();
      const raw =
        typeof res === 'string'
          ? res
          : (res as { message?: string | string[] }).message;
      const message = Array.isArray(raw) ? raw.join(', ') : (raw ?? exception.message);
      return {
        statusCode,
        code: CODE_BY_STATUS[statusCode] ?? 'HTTP_ERROR',
        message: FIXED_MESSAGES[statusCode] ?? message,
      };
    }

    if (isHttpError(exception) && exception.status < 500) {
      return {
        statusCode: exception.status,
        code: CODE_BY_STATUS[exception.status] ?? 'BAD_REQUEST',
        message:
          exception.status === 413 ? 'Request body is too large' : 'Malformed request',
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again later.',
    };
  }
}
