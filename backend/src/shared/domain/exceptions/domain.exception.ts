/** Stable machine-readable codes the frontend can switch on. */
export type DomainErrorCode =
  | 'EMAIL_TAKEN'
  | 'INVALID_CREDENTIALS'
  | 'USER_NOT_FOUND';

/**
 * Business-rule violation. Knows nothing about HTTP: the transport layer maps
 * `code` → status in `shared/http/domain-error-status.map.ts`.
 */
export class DomainException extends Error {
  constructor(
    message: string,
    public readonly code: DomainErrorCode,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class EmailAlreadyExistsException extends DomainException {
  constructor() {
    super('An account with this email already exists', 'EMAIL_TAKEN');
  }
}

/** Deliberately identical for "unknown email" and "wrong password" to avoid user enumeration. */
export class InvalidCredentialsException extends DomainException {
  constructor() {
    super('Invalid email or password', 'INVALID_CREDENTIALS');
  }
}

export class UserNotFoundException extends DomainException {
  constructor() {
    super('User not found', 'USER_NOT_FOUND');
  }
}
