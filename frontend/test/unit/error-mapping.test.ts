import { AxiosError } from 'axios';
import { http as mswHttp, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { mapAuthError } from '@/features/auth/domain/auth-errors';
import { ApiError, toApiError } from '@/shared/api/api-error';
import { http } from '@/shared/api/http';
import { apiError } from '../mocks/handlers';
import { server } from '../mocks/server';

/** Calls a throwaway endpoint whose response the test controls; returns the ApiError it fails with. */
async function failWith(response: () => Response): Promise<ApiError> {
  server.use(mswHttp.get('*/api/probe', response));
  try {
    await http.get('/api/probe');
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('Expected the request to fail');
}

describe('toApiError — every failure leaves the HTTP layer as one ApiError', () => {
  it('API error body → code, status, field errors, request id', async () => {
    const error = await failWith(() =>
      apiError(400, 'VALIDATION_ERROR', 'Validation failed', {
        details: [
          { field: 'email', messages: ['Email must be a valid email address', 'second'] },
          { field: 'password', messages: ['Password is required'] },
        ],
      }),
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'http', status: 400, code: 'VALIDATION_ERROR', requestId: 'test' });
    expect(error.fieldErrors).toEqual({
      email: 'Email must be a valid email address', // first message only
      password: 'Password is required',
    });
  });

  it('non-API error body (e.g. a proxy 502 page) → generic HTTP_ERROR', async () => {
    const error = await failWith(() => new HttpResponse('<html>Bad Gateway</html>', { status: 502 }));
    expect(error).toMatchObject({ kind: 'http', status: 502, code: 'HTTP_ERROR' });
    expect(error.message).toBe('Something went wrong. Please try again.');
  });

  it('server unreachable → kind "network" with a friendly message', async () => {
    const error = await failWith(() => HttpResponse.error());
    expect(error).toMatchObject({ kind: 'network', status: null, code: 'NETWORK_ERROR' });
    expect(error.message).toMatch(/can.t reach the server/i);
  });

  it('timeout → kind "timeout"', () => {
    expect(toApiError(new AxiosError('timeout', 'ECONNABORTED'))).toMatchObject({ kind: 'timeout', code: 'TIMEOUT' });
  });

  it('anything else → kind "unknown"', () => {
    expect(toApiError(new TypeError('boom'))).toMatchObject({ kind: 'unknown', code: 'UNKNOWN' });
  });

  it('helpers: isUnauthorized / isRateLimited', () => {
    expect(new ApiError('x', 'http', 401, 'UNAUTHORIZED').isUnauthorized).toBe(true);
    expect(new ApiError('x', 'http', 429, 'TOO_MANY_REQUESTS').isRateLimited).toBe(true);
  });
});

describe('mapAuthError — where the user sees each failure', () => {
  const err = (status: number, code: string, message = 'msg', fieldErrors = {}) =>
    new ApiError(message, 'http', status, code, fieldErrors);

  it('EMAIL_TAKEN → under the email field (type "taken" adds the sign-in link)', () => {
    expect(mapAuthError(err(409, 'EMAIL_TAKEN', 'An account with this email already exists'))).toEqual({
      fieldErrors: { email: { type: 'taken', message: 'An account with this email already exists' } },
    });
  });

  it('INVALID_CREDENTIALS → one generic form message (never says which field)', () => {
    expect(mapAuthError(err(401, 'INVALID_CREDENTIALS'))).toEqual({
      fieldErrors: {},
      alert: { tone: 'error', message: 'Invalid email or password.' },
    });
  });

  it('TOO_MANY_REQUESTS → calm "info" notice, not an error', () => {
    expect(mapAuthError(err(429, 'TOO_MANY_REQUESTS')).alert).toEqual({
      tone: 'info',
      message: 'Too many attempts. Please wait a minute and try again.',
    });
  });

  it('VALIDATION_ERROR → known fields under the field, unknown ones in the form alert', () => {
    const mapped = mapAuthError(
      err(400, 'VALIDATION_ERROR', 'Validation failed', { name: 'Name is required', role: 'property role should not exist' }),
    );
    expect(mapped.fieldErrors).toEqual({ name: { type: 'server', message: 'Name is required' } });
    expect(mapped.alert).toEqual({ tone: 'error', message: 'property role should not exist' });
  });

  it('network/timeout → their own friendly message', () => {
    const offline = new ApiError("Can't reach the server.", 'network', null, 'NETWORK_ERROR');
    expect(mapAuthError(offline).alert).toEqual({ tone: 'error', message: "Can't reach the server." });
  });

  it('500 / unknown → generic message, no internals', () => {
    expect(mapAuthError(err(500, 'INTERNAL_ERROR', 'stack trace…')).alert?.message).toBe(
      'Something went wrong. Please try again.',
    );
    expect(mapAuthError(new Error('weird')).alert?.message).toBe('Something went wrong. Please try again.');
  });
});
