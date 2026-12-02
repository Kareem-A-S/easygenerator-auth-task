import { useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [signOutReason, setSignOutReason] = useState<SignOutReason | null>(null);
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

  // Server answered 401 while we believed we were signed in → the session expired.
  useEffect(
    () =>
      sessionEvents.on('unauthorized', () => {
        const current = queryClient.getQueryData<User | null>(SESSION_QUERY_KEY);
        if (current) endSession('expired');
      }),
    [endSession, queryClient],
  );

  // Another tab signed out → follow it, without re-broadcasting.
  // The channel is created per effect run: StrictMode mounts → unmounts → remounts,
  // and a channel created once and closed in cleanup would be dead on the real mount.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(AUTH_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<AuthBroadcast>) => {
      if (event.data?.type === 'signed-out') endSession('other-tab', { broadcast: false });
    };
    return () => {
      channel.close();
      if (channelRef.current === channel) channelRef.current = null;
    };
  }, [endSession]);

  const value = useMemo(
    () => ({
      signOutReason,
      endSession,
      clearSignOutReason: () => setSignOutReason(null),
    }),
    [signOutReason, endSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
