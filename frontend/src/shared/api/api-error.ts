import { isAxiosError } from 'axios';

/** Error body produced by the API's AllExceptionsFilter. */
interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: { field: string; messages: string[] }[];
  requestId?: string;
}

export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'unknown';

/**
 * The one error type the UI deals with. Components switch on `code`
 * (e.g. EMAIL_TAKEN) and read `fieldErrors` — never on raw axios internals.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;
  readonly requestId?: string;

  constructor(
    message: string,
    kind: ApiErrorKind,
    status: number | null,
    code: string,
    fieldErrors: Record<string, string> = {},
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isRateLimited() {
    return this.status === 429;
  }
}

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as ApiErrorBody).code === 'string' &&
    typeof (data as ApiErrorBody).message === 'string'
  );
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('The server took too long to respond. Please try again.', 'timeout', null, 'TIMEOUT');
    }
    if (!error.response) {
      return new ApiError("Can't reach the server. Check your connection and try again.", 'network', null, 'NETWORK_ERROR');
    }

    const { status, data } = error.response;
    if (isApiErrorBody(data)) {
      // First message per field is enough for an inline error.
      const fieldErrors = Object.fromEntries(
        (data.details ?? []).map(({ field, messages }) => [field, messages[0] ?? 'Invalid value']),
      );
      return new ApiError(data.message, 'http', status, data.code, fieldErrors, data.requestId);
    }
    return new ApiError('Something went wrong. Please try again.', 'http', status, 'HTTP_ERROR');
  }

  return new ApiError('Something went wrong. Please try again.', 'unknown', null, 'UNKNOWN');
}
