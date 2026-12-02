import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/api-error';
import { authApi } from '@/shared/auth/auth.api';
import type { User } from '@/shared/auth/types';

export const SESSION_QUERY_KEY = ['session'] as const;

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous';

/** `null` = signed out. A 401 is an answer, not an error. */
async function fetchSession(): Promise<User | null> {
  try {
    return await authApi.me();
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) return null;
    throw error;
  }
}

/**
 * The single source of truth for "who is signed in", backed by GET /users/me.
 * The browser sends the httpOnly cookie; we only ever see the public user.
 */
export function useSession() {
  const query = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: fetchSession,
    staleTime: 5 * 60_000,
  });

  const user = query.data ?? null;
  const status: SessionStatus = query.isPending
    ? 'loading'
    : user
      ? 'authenticated'
      : 'anonymous';

  return { user, status, error: query.error, refetch: query.refetch };
}
