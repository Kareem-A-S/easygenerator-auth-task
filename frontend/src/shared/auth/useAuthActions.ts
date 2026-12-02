import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiError } from '@/shared/api/api-error';
import { authApi } from '@/shared/auth/auth.api';
import { SESSION_QUERY_KEY } from '@/shared/auth/session';
import { useSessionContext } from '@/shared/auth/session-context';
import type { SignInInput, SignUpInput, User } from '@/shared/auth/types';

/** On success the server has set the cookie; seed the session cache directly (no extra /me call). */
function useStartSession() {
  const queryClient = useQueryClient();
  const { clearSignOutReason } = useSessionContext();
  return (user: User) => {
    clearSignOutReason();
    queryClient.setQueryData<User | null>(SESSION_QUERY_KEY, user);
  };
}

export function useSignIn() {
  const startSession = useStartSession();
  return useMutation<User, ApiError, SignInInput>({
    mutationFn: authApi.signIn,
    onSuccess: startSession,
  });
}

export function useSignUp() {
  const startSession = useStartSession();
  return useMutation<User, ApiError, SignUpInput>({
    mutationFn: authApi.signUp,
    onSuccess: startSession,
  });
}

export function useSignOut() {
  const { endSession } = useSessionContext();
  return useMutation<void, ApiError, void>({
    mutationFn: authApi.signOut,
    // Even if the request fails (offline), the user asked to leave: end the local session.
    onSettled: () => endSession('user'),
  });
}
