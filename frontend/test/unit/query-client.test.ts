import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { queryClient } from '@/shared/api/query-client';

const retry = queryClient.getDefaultOptions().queries?.retry as (count: number, error: unknown) => boolean;
const http = (status: number) => new ApiError('x', 'http', status, 'X');

describe('query retry policy — retry only what can succeed on retry', () => {
  it.each([
    ['network failure', new ApiError('x', 'network', null, 'NETWORK_ERROR'), true],
    ['timeout', new ApiError('x', 'timeout', null, 'TIMEOUT'), true],
    ['500', http(500), true],
    ['503', http(503), true],
    ['400', http(400), false],
    ['401 (signed out is an answer, not a glitch)', http(401), false],
    ['404', http(404), false],
    ['429 (retrying would only extend the block)', http(429), false],
    ['non-API error', new Error('bug'), false],
  ])('%s → retry=%s', (_label, error, expected) => {
    expect(retry(0, error)).toBe(expected);
  });

  it('gives up after 2 retries even for retryable errors', () => {
    expect(retry(1, http(500))).toBe(true);
    expect(retry(2, http(500))).toBe(false);
  });

  it('mutations (sign-in/up/out) are never retried automatically', () => {
    expect(queryClient.getDefaultOptions().mutations?.retry).toBe(false);
  });
});
