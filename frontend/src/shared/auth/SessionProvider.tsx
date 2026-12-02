import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '@/shared/auth/auth.api';
import { SESSION_QUERY_KEY } from '@/shared/auth/session';
import {
  SessionContext,
  type SessionContextValue,
  type SignOutReason,
} from '@/shared/auth/session-context';
import {
  AUTH_CHANNEL,
  sessionEvents,
  type AuthBroadcast,
} from '@/shared/auth/session-events';
import type { User } from '@/shared/auth/types';

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [signOutReason, setSignOutReason] = useState<SignOutReason | null>(null);
  const [leaving, setLeaving] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const endSession = useCallback<SessionContextValue['endSession']>(
    (reason, { broadcast = true } = {}) => {
      // Drop every cached query (other users' data must never linger), then mark signed out.
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== SESSION_QUERY_KEY[0] });
      queryClient.setQueryData<User | null>(SESSION_QUERY_KEY, null);
      setSignOutReason(reason);
      if (broadcast) channelRef.current?.postMessage({ type: 'signed-out' } satisfies AuthBroadcast);
    },
    [queryClient],
  );

  const fadeMs = () => (prefersReducedMotion() ? 0 : 700);

  /**
   * Same calm order for every sign-out: veil first, then end the session underneath,
   * so the route switch to /signin is never seen as a sudden cut.
   */
  const endSessionCalmly = useCallback(
    (reason: SignOutReason, options?: { broadcast?: boolean }) => {
      setLeaving(true);
      setTimeout(() => endSession(reason, options), fadeMs());
    },
    [endSession],
  );

  // Server answered 401 while we believed we were signed in → the session expired.
  useEffect(
    () =>
      sessionEvents.on('unauthorized', () => {
        const current = queryClient.getQueryData<User | null>(SESSION_QUERY_KEY);
        if (current) endSessionCalmly('expired');
      }),
    [endSessionCalmly, queryClient],
  );

  // Another tab signed out → follow it, without re-broadcasting.
  // The channel is created per effect run: StrictMode mounts → unmounts → remounts,
  // and a channel created once and closed in cleanup would be dead on the real mount.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(AUTH_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<AuthBroadcast>) => {
      if (event.data?.type === 'signed-out') endSessionCalmly('other-tab', { broadcast: false });
    };
    return () => {
      channel.close();
      if (channelRef.current === channel) channelRef.current = null;
    };
  }, [endSessionCalmly]);

  /**
   * Calm sign-out: the veil fades in over the current page while the API call runs,
   * and only then does the session end — so the route switch happens out of sight.
   * Even if the request fails (offline), the user asked to leave: end the local session.
   */
  const signOut = useCallback(async () => {
    setLeaving(true);
    const fadeOut = new Promise((resolve) => setTimeout(resolve, fadeMs()));
    await Promise.allSettled([authApi.signOut(), fadeOut]);
    endSession('user');
  }, [endSession]);

  const value = useMemo<SessionContextValue>(
    () => ({
      signOutReason,
      leaving,
      signOut,
      endSession,
      clearSignOutReason: () => {
        setSignOutReason(null);
        setLeaving(false);
      },
    }),
    [signOutReason, leaving, signOut, endSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
