import axios from 'axios';
import { toApiError } from '@/shared/api/api-error';
import { env } from '@/shared/config/env';

/**
 * Single HTTP client. `withCredentials` makes the browser attach the httpOnly
 * auth cookie; the token itself is never visible to JavaScript.
 */
export const http = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  timeout: 10_000,
  // Content-Type is set by axios only when a body is sent.
  headers: { Accept: 'application/json' },
});

// Every failure leaves this layer as an ApiError.
http.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
);
