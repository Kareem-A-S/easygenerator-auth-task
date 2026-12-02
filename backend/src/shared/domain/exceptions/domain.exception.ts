export class DomainException extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = 'DomainException';
  }
}

export class ConflictException extends DomainException {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
  }
}

export class UnauthorizedDomainException extends DomainException {
  constructor(message = 'Invalid credentials') {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class NotFoundException extends DomainException {
  constructor(message: string) {
    super(message, 'NOT_FOUND', 404);
  }
}
