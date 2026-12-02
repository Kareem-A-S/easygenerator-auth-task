import axios from 'axios';
import { toApiError } from '@/shared/api/api-error';
import { sessionEvents } from '@/shared/auth/session-events';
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

/** 401s from these are expected answers ("wrong password"), not a lost session. */
const AUTH_ENDPOINTS = ['/auth/signin', '/auth/signup', '/auth/logout'];

// Every failure leaves this layer as an ApiError.
http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    const url = (error as { config?: { url?: string } }).config?.url ?? '';
    if (apiError.isUnauthorized && !AUTH_ENDPOINTS.some((path) => url.endsWith(path))) {
      sessionEvents.emit('unauthorized');
    }
    return Promise.reject(apiError);
  },
);
