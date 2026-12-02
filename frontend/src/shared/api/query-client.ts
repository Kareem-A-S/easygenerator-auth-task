import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/api-error';

const MAX_RETRIES = 2;

/** Retry only what can succeed on retry: network blips and 5xx — never 4xx. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  if (error instanceof ApiError) {
    return error.kind !== 'http' || (error.status ?? 0) >= 500;
  }
  return false;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      staleTime: 60_000,
      refetchOnWindowFocus: true,
    },
    mutations: {
      // Auth mutations must never be replayed automatically.
      retry: false,
    },
  },
});
