import { createContext, useContext } from 'react';

/** Why the user was last signed out — drives the calm sign-out screen. */
export type SignOutReason = 'user' | 'expired' | 'other-tab';

export interface SessionContextValue {
  signOutReason: SignOutReason | null;
  /** Clears the session locally (cache + other tabs) and records why. */
  endSession: (reason: SignOutReason, options?: { broadcast?: boolean }) => void;
  clearSignOutReason: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSessionContext(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSessionContext must be used inside <SessionProvider>');
  return context;
}
