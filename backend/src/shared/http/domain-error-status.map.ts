import { HttpStatus } from '@nestjs/common';
import { DomainErrorCode } from '@shared/domain/exceptions/domain.exception';

/**
 * The only place a domain error becomes an HTTP status.
 * `Record<DomainErrorCode, …>` makes adding a code without a mapping a compile error.
 */
export const DOMAIN_ERROR_STATUS: Record<DomainErrorCode, HttpStatus> = {
  EMAIL_TAKEN: HttpStatus.CONFLICT,
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  USER_NOT_FOUND: HttpStatus.NOT_FOUND,
};
